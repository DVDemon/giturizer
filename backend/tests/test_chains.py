from archdiscovery.pipeline.chains import build_call_chains


def test_build_call_chains_structure() -> None:
    flows = [
        {
            "input": {
                "operation": "GET /api/v1/graph/{}",
                "source": "http",
                "service": "graph-service",
                "handler": {"file": "a.cpp", "line": 10, "symbol": "get"},
            },
            "output": {
                "callee": "storage->Execute",
                "kind": "postgresql",
                "targets": ["SELECT id FROM graph"],
                "urls": [],
                "file": "a.cpp",
                "line": 20,
            },
        },
        {
            "input": {
                "operation": "GET /api/v1/graph/{}",
                "source": "http",
                "service": "graph-service",
                "handler": {"file": "a.cpp", "line": 10, "symbol": "get"},
            },
            "output": {
                "callee": "cache->Get",
                "kind": "redis",
                "targets": ["graph:1"],
                "urls": [],
                "file": "a.cpp",
                "line": 15,
            },
        },
    ]

    chains = build_call_chains(flows, [{"name": "Graph"}])
    assert len(chains) == 1
    chain = chains[0]
    assert chain["entry"]["protocol"] == "rest"
    assert chain["entry"]["identification"] == "GET /api/v1/graph/{}"
    assert chain["entry"]["service"] == "graph-service"

    steps = chain["steps"]
    # отсортированы по номеру строки: redis (15) затем postgresql (20)
    assert [step["number"] for step in steps] == [1, 2]
    assert steps[0]["technology"] == "redis"
    assert steps[0]["identification"] == "graph:1"
    assert steps[0]["data_model"] == {"name": "Graph", "source": "ast"}
    assert steps[1]["technology"] == "postgresql"
    assert steps[1]["identification"] == "SELECT id FROM graph"
    assert steps[1]["data_model"] == {"name": "Graph", "source": "ast"}


def test_build_call_chains_protocol_rabbit() -> None:
    flows = [
        {
            "input": {
                "operation": "CONSUME ${queue.build.name}",
                "source": "rabbitmq",
                "service": "capability-service",
                "handler": {"file": "Consumer.java", "line": 5, "symbol": "onMessage"},
            },
            "output": {
                "callee": "rabbitService.sendMessage",
                "kind": "rabbitmq",
                "targets": [],
                "urls": [],
                "file": "Consumer.java",
                "line": 8,
            },
        }
    ]
    chains = build_call_chains(flows, [])
    assert chains[0]["entry"]["protocol"] == "rabbit"
    assert chains[0]["steps"][0]["technology"] == "rabbit"
    assert chains[0]["steps"][0]["identification"] == "rabbitService.sendMessage"


def test_build_call_chains_links_sql_table_to_model() -> None:
    flows = [
        {
            "input": {
                "operation": "ANY /user-handler",
                "source": "http",
                "service": "user-service",
                "handler": {"file": "user_handler.cpp", "line": 15, "symbol": "handle"},
            },
            "output": {
                "callee": "storage_->Execute",
                "kind": "postgresql",
                "targets": ["select login from users where login=$1"],
                "urls": [],
                "file": "user.cpp",
                "line": 51,
            },
        }
    ]
    chains = build_call_chains(flows, [{"name": "User", "source": "ast"}])
    assert chains[0]["steps"][0]["data_model"] == {"name": "User", "source": "ast"}


def test_identification_ignores_junk_literals_for_database() -> None:
    flows = [
        {
            "input": {
                "operation": "GET /api/v1/diagram/deployment",
                "source": "http",
                "service": "graph-service",
                "handler": {"file": "a.java", "line": 1, "symbol": "get"},
            },
            "output": {
                "callee": "genericRepository.findIncomingRelationshipsByContainerInstance",
                "kind": "database",
                "targets": ["id"],
                "urls": [],
                "file": "a.java",
                "line": 10,
            },
        },
        {
            "input": {
                "operation": "GET /api/v1/diagram/deployment",
                "source": "http",
                "service": "graph-service",
                "handler": {"file": "a.java", "line": 1, "symbol": "get"},
            },
            "output": {
                "callee": "jdbcTemplate.query",
                "kind": "postgresql",
                "targets": ["select id from graph where id = ?"],
                "urls": [],
                "file": "a.java",
                "line": 20,
            },
        },
    ]
    chains = build_call_chains(flows, [])
    steps = chains[0]["steps"]
    # произвольный аргумент "id" не должен становиться идентификацией
    assert (
        steps[0]["identification"]
        == "genericRepository.findIncomingRelationshipsByContainerInstance"
    )
    # реальный SQL — идентификация
    assert steps[1]["identification"] == "select id from graph where id = ?"
