from pathlib import Path

from archdiscovery.analyzer.syntax.analyze import analyze_syntax


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def test_java_webclient_marker(tmp_path: Path) -> None:
    write(
        tmp_path / "src" / "OrderController.java",
        '@RestController\n@RequestMapping("/orders")\nclass OrderController {\n'
        "  private final BillingClient billing;\n"
        '  @GetMapping("/{id}")\n  public void get() { billing.fetch(); }\n}\n'
        'class BillingClient {\n  void fetch() { WebClient.create().get().uri("http://billing/api/v1/x").retrieve(); }\n}\n',
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json")
    assert result["outbound_calls"][0]["output"]["kind"] == "http"


def test_python_urllib3_marker(tmp_path: Path) -> None:
    write(
        tmp_path / "app.py",
        "from fastapi import APIRouter\nimport urllib3\n"
        'router = APIRouter(prefix="/orders")\n'
        '@router.get("/{id}")\n'
        "def get(id: str):\n"
        "    return billing.fetch()\n"
        "def fetch():\n"
        '    return urllib3.PoolManager().request("GET", "http://billing/api/v1/x")\n',
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json")
    assert result["outbound_calls"][0]["output"]["kind"] == "http"


def test_java_kafka_consumer_starts_chain(tmp_path: Path) -> None:
    write(
        tmp_path / "src" / "OrderConsumer.java",
        "import org.springframework.kafka.annotation.KafkaListener;\n"
        "class OrderConsumer {\n"
        "  private final OrderStore store;\n"
        '  @KafkaListener(topics = "orders")\n'
        "  public void listen(String message) { store.save(message); }\n}\n"
        "class OrderStore {\n"
        '  void save(String m) { jdbcTemplate.update("insert into orders values (?)", m); }\n}\n',
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json")
    assert result["consumers"], result
    assert result["consumers"][0]["kind"] == "kafka"
    assert result["consumers"][0]["topic"] == "orders"
    call = next(
        (item for item in result["outbound_calls"] if item["input"]["source"] == "kafka"),
        None,
    )
    assert call is not None
    assert call["input"]["operation"] == "CONSUME orders"
    assert call["output"]["kind"] == "postgresql"


def test_python_celery_consumer_starts_chain(tmp_path: Path) -> None:
    write(
        tmp_path / "tasks.py",
        "from celery import shared_task\nimport redis\n"
        '@shared_task(name="process_order")\n'
        "def process(order_id: str):\n"
        "    return cache_get(order_id)\n"
        "def cache_get(key):\n"
        '    return redis.Redis().get("order:" + key)\n',
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json")
    assert result["consumers"], result
    assert result["consumers"][0]["kind"] == "celery"
    call = next(
        (item for item in result["outbound_calls"] if item["input"]["source"] == "celery"),
        None,
    )
    assert call is not None
    assert call["output"]["kind"] == "redis"


def test_jsonnode_get_is_not_redis(tmp_path: Path) -> None:
    write(
        tmp_path / "src" / "GraphConsumers.java",
        "import org.springframework.data.redis.core.RedisTemplate;\n"
        "import com.fasterxml.jackson.databind.JsonNode;\n"
        "@RestController\nclass GraphConsumers {\n"
        "  JsonNode jsonNode;\n"
        "  RedisTemplate<String, String> redisTemplate;\n"
        '  @GetMapping("/x")\n'
        "  public void x() {\n"
        '    jsonNode.get("taskKey");\n'
        '    redisTemplate.opsForValue().get("k");\n'
        "  }\n"
        "}\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json")
    calls = result["outbound_calls"]
    assert calls, calls
    assert all(call["output"]["kind"] == "redis" for call in calls)
    assert all("jsonNode" not in call["output"]["callee"] for call in calls)
    assert any("redisTemplate" in call["output"]["callee"] for call in calls)


def test_send_message_to_process_is_rabbitmq_not_sqs(tmp_path: Path) -> None:
    write(
        tmp_path / "src" / "GraphConsumers.java",
        "@RestController\nclass GraphConsumers {\n"
        "  ApplicationService applicationService;\n"
        '  @GetMapping("/x")\n'
        '  public void x() { applicationService.sendMessageToProcess("create_global_graph"); }\n'
        "}\n"
        "class ApplicationService {\n"
        '  void sendMessageToProcess(String s) { rabbitTemplate.convertAndSend("q", s); }\n'
        "}\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json")
    kinds = {item["output"]["kind"] for item in result["outbound_calls"]}
    assert kinds == {"rabbitmq"}, kinds
