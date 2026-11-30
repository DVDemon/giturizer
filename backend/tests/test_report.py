from archdiscovery.pipeline.report import build_report


def test_build_report_groups_api_and_deployment() -> None:
    report = build_report(
        technologies=[
            {
                "name": "Maven",
                "kind": "build",
                "version": "3.9.9",
                "evidence": "services/shop/pom.xml",
            }
        ],
        api_specs=[
            {
                "kind": "annotations",
                "name": "services/shop/main.py",
                "spec": {
                    "file": "services/shop/main.py",
                    "framework": "fastapi",
                    "endpoints": [
                        {"method": "GET", "path": "/items"},
                        {"method": "POST", "path": "/items"},
                    ],
                },
            },
            {
                "kind": "openapi",
                "name": "openapi.yaml",
                "spec": {
                    "paths": {
                        "/health": {
                            "get": {
                                "tags": ["shop"],
                                "summary": "Health check",
                            }
                        }
                    }
                },
            },
        ],
        deployment={
            "compose": [
                {
                    "services": [
                        {
                            "name": "db",
                            "image": "postgres:15-alpine",
                            "ports": ["5432:5432"],
                            "depends_on": [],
                        }
                    ]
                }
            ],
            "dockerfiles": [
                {
                    "file": "Dockerfile",
                    "base_images": ["python:3.12-slim"],
                    "exposed_ports": ["8000"],
                }
            ],
        },
    )

    assert report["technologies"] == [
        {
            "name": "Maven",
            "type": "build",
            "version": "3.9.9",
            "description": "services/shop/pom.xml",
        }
    ]
    services = {item["service"]: item["methods"] for item in report["api"]}
    assert set(services) == {"shop"}
    assert {method["operation"] for method in services["shop"]} >= {
        "GET /items",
        "POST /items",
    }
    assert services["shop"][0]["technology"] in {"fastapi", "OpenAPI"}
    assert any(method["operation"] == "GET /health" for method in services["shop"])

    methods = {item["method"]: item["services"] for item in report["deployment"]}
    assert methods["Docker Compose"][0]["image"] == "postgres"
    assert methods["Docker Compose"][0]["image_version"] == "15-alpine"
    assert methods["Docker Compose"][0]["ports"] == ["5432:5432"]
    assert methods["Dockerfile"][0]["image"] == "python"
    assert methods["Dockerfile"][0]["image_version"] == "3.12-slim"


def test_build_report_attaches_service_to_api_flows() -> None:
    report = build_report(
        technologies=[],
        api_specs=[
            {
                "kind": "annotations",
                "name": "services/shop/main.py",
                "spec": {
                    "file": "services/shop/main.py",
                    "framework": "fastapi",
                    "endpoints": [{"method": "GET", "path": "/items"}],
                },
            }
        ],
        deployment={},
        api_flows=[
            {
                "input": {
                    "operation": "GET /items",
                    "handler": {
                        "file": "services/shop/main.py",
                        "line": 3,
                        "symbol": "list_items",
                    },
                },
                "path": [],
                "output": {
                    "callee": "requests.get",
                    "file": "services/shop/main.py",
                    "line": 10,
                    "urls": ["https://api.example.com"],
                    "kind": "http",
                },
                "confidence": 0.75,
                "status": "partial",
            }
        ],
    )

    assert report["api_flows"][0]["input"]["service"] == "shop"


def test_syntax_specs_derive_service_from_file() -> None:
    from archdiscovery.services.syntax_api import syntax_specs

    handlers = [
        {
            "method": "GET",
            "path": "/api/v1/session/{}",
            "framework": "FastAPI",
            "handler": {"file": "services/ai-chat/app/api/v1/sessions.py", "symbol": "get_session"},
        },
        {
            "method": "GET",
            "path": "/api/v1/product/{}",
            "framework": "Spring",
            "handler": {
                "file": "services/products-service/src/main/java/ru/beeline/controller/ProductController.java",
                "symbol": "get",
            },
        },
    ]
    specs = syntax_specs(handlers, "BeeAtlas")
    by_service = {spec["spec"]["service"]: spec for spec in specs}
    assert "ai-chat" in by_service
    assert "products-service" in by_service
    assert "BeeAtlas" not in by_service
