# ADR-0029: Анализ модели данных сервиса

- **Статус:** Принято (S1 + S2 + S3 + линковка реализованы)
- **Дата:** 2026-11-29

## Контекст

ArchDiscovery восстанавливает архитектуру из кода: контейнеры, API, API-flow, технологии.
Следующий шаг — **модель данных каждого сервиса**: какие сущности/поля/типы сервис
принимает на вход и отдаёт наружу, и как они связаны.

У нас уже есть:

- `api_flows` — «входная операция → цепочка вызовов → внешний вызов» (см. ADR-0023–0026);
- каталог API (`report.api`) из OpenAPI/gRPC/GraphQL/аннотаций и syntax-handler'ов;
- syntax-index (Tree-sitter) по Java/TS/Python/C++/Go/C#/C.

Задача — привязать к каждой входной операции её **контракт данных**: request DTO (тело,
путь, query) и response DTO (тело ответа), а из этих DTO — набор полей с типами
(«модель данных»). Входы и выходы берём из `api_flows`: `input` — что получает сервис,
`output` — что отправляет наружу.

## Решение

Использовать **послойный анализ с оценкой достоверности** (confidence), а не один
источник. Слои упорядочены по надёжности:

| Слой | Источник | Достоверность |
|---|---|---|
| S1 | Декларативные схемы: OpenAPI `components.schemas`, gRPC `message`, GraphQL типы, JSON Schema | **высокая** |
| S2 | Типизированные DTO/entity-классы из AST + аннотации сериализации | высокая/средняя |
| S3 | Shape, восстановленный по точкам сериализации/десериализации в handler-коде | средняя |
| S4 | Эвристика по именам полей/литералам (fallback) | низкая |

Алгоритм:

1. Для каждой входной операции из `api_flows`/каталога найти request/response типы:
   - в S1 — по `operationId`/`tags`/`parameters`/`requestBody`/`responses`;
   - в S2 — по сигнатуре handler: `@RequestBody DTO`, `Pydantic`-модель, `Body As<T>`,
     `struct`, параметры.
2. Резолвить тип до полей: поля + вложенные типы + связи (вложенность/массивы/refs).
3. Проставить `confidence` по слою, из которого поле получено, и `source` (файл/строка).
4. Сохранить в отчёт как `data_models` (per-service), связав с `api_flows` через операцию.

Итоговая модель:

```json
{
  "service": "shop",
  "operations": [
    {
      "operation": "POST /orders/{}/pay",
      "request": {"ref": "PayOrderRequest", "confidence": "high", "source": "openapi"},
      "response": {"ref": "Order", "confidence": "high", "source": "pydantic"}
    }
  ],
  "entities": [
    {"name": "Order", "fields": [{"name": "id", "type": "string", "source": "..."}]}
  ]
}
```

## Достоверность по языкам/фреймворкам

| Язык / фреймворк | S1 (схемы) | S2 (DTO/entity) | S3 (shape) | Итог |
|---|---|---|---|---|
| Java Spring (springdoc/swagger) | высокая | высокая (Jackson `@JsonProperty`, Hibernate `@Entity`) | средняя | **высокая** |
| Java JAX-RS | средняя | высокая (POJO + Jackson/JAXB) | средняя | высокая |
| Python FastAPI | высокая (авто OpenAPI) | высокая (Pydantic) | средняя | **высокая** |
| Python Flask | низкая | средняя (dataclass/marshmallow) | средняя | средняя |
| Node/NestJS | средняя (`@nestjs/swagger`) | средняя (TS-интерфейсы + `class-validator`) | средняя | **средняя-высокая** |
| Node/Express | низкая | средняя (TS-типы, zod/joi) | средняя | средняя |
| Go (gin/echo/chi) | низкая | высокая (struct + `json`-теги) | высокая | **высокая** |
| C# ASP.NET Core (Swashbuckle) | высокая | высокая (record/class + `[JsonProperty]`) | средняя | **высокая** |
| C++ userver | средняя (OpenAPI отдельно) | средняя (`formats::json` + `As<T>`) | средняя | средняя |
| C++ POCO | низкая | средняя (классы + сериализация) | средняя | средняя |
| C++ boost::beast | низкая | низкая (raw `string_body`) | низкая | низкая |
| C | — | — | низкая | низкая |

Пояснения:

- **S1** наиболее надёжен: схема уже формальна и связывает операцию с типами. Слабые места:
  расхождение схемы и кода (устаревший OpenAPI), отсутствие схемы.
- **S2** даёт тип из кода и не зависит от наличия OpenAPI, но требует резолва
  дженериков/наследования/интерфейсов. Для Go/C#/Java — стабильно; для TS-интерфейсов
  — нет рантайма, но AST-извлекаемо; для C++ userver — `As<T>`/`serialize` точек.
- **S3** полезен, когда DTO не выделен в отдельный тип (inline-сериализация в handler,
  динамический JSON). Менее надёжен из-за ветвлений и рантайм-ключей.
- **S4** — только как подсказка (имя поля, литералы), не как источник фактов.

## Альтернативы

- **Только S1 (OpenAPI/gRPC/GraphQL)** — просто, но покрытие неполное: у Go/Express/C++
  схем часто нет.
- **Только S2 (AST-парсинг DTO)** — шире покрытие, но нужно писать резолверы типов для
  каждого языка и трудно связать с операцией без аннотаций.
- **Runtime-трафик (OpenTelemetry/logs)** — самая точная модель, но требует
  инструментирования и доступа к трафику; вне рамок статического анализа (v2).
- **LLM-подсказка по коду** — недетерминированно, не годится как единственный источник.

Выбран комбинированный S1+S2+S3 с confidence, чтобы: максимальное покрытие, честная
оценка достоверности и возможность постепенно наращивать резолверы.

## Последствия

- (+) Модель данных связывается с API-flow и сервисом; видны вложенность и типы полей.
- (+) Confidence прозрачно показывает, откуда взято поле и насколько ему можно верить.
- (−) Нужны отдельные резолверы DTO/типов по языкам (Java/Jackson, Pydantic, Go struct,
  C# records, TS-интерфейсы, C++ formats::json) — объём работ.
- (−) Дженерики, наследование, union-типы и рантайм-ключи снижают точность S2/S3.
- (−) Устаревшие/несинхронизированные OpenAPI-схемы могут противоречить коду — нужна
  пометка «schema drift».
- При отсутствии схем и типизированных DTO модель будет частичной (только S3/S4).

## Roadmap

1. [x] S2-резолверы: Go struct (`json`-теги), C# records/classes, Java classes, Python
   Pydantic/dataclass, TS-интерфейсы, C++ struct. Модуль `analyzer/syntax/datamodel.py`.
2. [x] Привязка request/response типов к операциям: S1 (OpenAPI/gRPC) **и S2**
   (handler → `@RequestBody`/return type, Python return type, C#/Go) → `report.data_model_links`.
   Несвязанные модели из `data_models` отбрасываются.
3. [x] S1-подключение: OpenAPI `components.schemas` (+ `allOf`/`$ref`), gRPC `message`,
   GraphQL-типы → `report.data_models` (source=openapi/grpc/graphql, confidence=high).
4. [x] S3-shape: inline-сериализация (Python dict, TS object, Go map, C++ userver
   `MakeObject`, C# anonymous object) → `source=shape`, `confidence=low`.
5. [x] Вывод `data_models` в отчёт (`report.data_models`) + вкладка UI «Данные».
