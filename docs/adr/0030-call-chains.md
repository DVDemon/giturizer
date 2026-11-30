# ADR-0030: Структурированные цепочки вызовов (chains)

- **Статус:** Принято
- **Дата:** 2026-11-30

## Контекст

`api_flows` (ADR-0024/0025) — плоский список потоков «входная операция → внешний вызов».
Каждая запись содержит `input`, `path` (внутренняя цепочка методов) и `output`, но:

- нет явной **начальной точки** (протокол, идентификация endpoint/очереди/топика, исходник);
- внешние вызовы одной входной операции не упорядочены (нет «шага»);
- нет единого места, где указаны технология, идентификация (endpoint/SQL/ключ) и
  ссылка на модель данных для каждого внешнего вызова.

Потребителям (UI, отчёты) нужна последовательность:

1. входная точка: протокол + идентификация + исходник с номером строки;
2. шаги: номер, технология, идентификация, модель данных, код+строка.

## Решение

Ввести структуру **`chains`** в отчёт (`report.chains`):

```json
{
  "entry": {
    "protocol": "rest",
    "identification": "POST /api/v1/graph/{}",
    "file": "GraphController.java",
    "line": 42,
    "service": "architect-graph-service"
  },
  "steps": [
    {"number": 1, "technology": "postgresql",
     "identification": "SELECT id FROM graph",
     "data_model": {"name": "Graph", "source": "ast"},
     "file": "GraphStorage.java", "line": 57, "callee": "storage->Execute"}
  ]
}
```

Правила построения (`pipeline/chains.py::build_call_chains`):

1. группировка `api_flows` по `input.operation`;
2. `entry.protocol` — из `input.source` (`http→rest`, `rabbitmq→rabbit`, `kafka→kafka`, …);
3. `entry.identification` — нормализованная операция (`METHOD /path` или `CONSUME <topic>`);
4. шаги сортируются по `(output.file, output.line)` и нумеруются;
5. `step.technology` — маппинг `output.kind` (`http→rest`, `rabbitmq→rabbit`,
   `database→database`, `postgresql/mysql/mongodb/redis/clickhouse/neo4j/s3`);
6. `step.identification` — `urls[0]` → самый длинный `target` (SQL/ключ) → `callee`;
7. `step.data_model` — эвристика: токены `callee`/`identification` сравниваются
   с именами моделей (нормализация + единственное число); ссылка `{name, source}` или `null`.

## Альтернативы

- **Оставить `api_flows`** и достраивать последовательности в UI. Отклонено: логика
  группировки/нумерации продублируется в каждом потребителе, а модель данных недоступна.
- **Полный вывод типов аргументов внешних вызовов** для привязки `data_model` — дорого;
  отложено, сейчас эвристика по имени/таблице.

## Последствия

- Отчёт: `technologies`, `api`, `deployment`, `api_flows`, `data_models`,
  `data_model_links`, `chains`; `api_flows` сохранён для обратной совместимости.
- UI «API-потоки»: список по входной точке (протокол/идентификация/шаги/технологии/
  сервис/исходник) и детальный экран с шагами (№/технология/идентификация/модель/код)
  и UML sequence diagram.
- Точность `data_model` на шагах — эвристика; при отсутствии связи — `null`.
- Для старых снапшотов отчёт собирается лениво; `chains` присутствует в ответе.
