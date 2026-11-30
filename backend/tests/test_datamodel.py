from pathlib import Path

from archdiscovery.analyzer.syntax.analyze import analyze_syntax


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def test_go_struct_model(tmp_path: Path) -> None:
    write(
        tmp_path / "order.go",
        "package model\n"
        "type Order struct {\n"
        '    ID   string `json:"id"`\n'
        '    Total float64 `json:"total"`\n'
        "}\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["go"])
    assert result["data_models"] == [
        {
            "name": "Order",
            "kind": "struct",
            "language": "go",
            "file": "order.go",
            "line": 2,
            "source": "ast",
            "confidence": "high",
            "fields": [
                {"name": "ID", "type": "string", "line": 3, "json_name": "id"},
                {"name": "Total", "type": "float64", "line": 4, "json_name": "total"},
            ],
        }
    ]


def test_python_pydantic_model(tmp_path: Path) -> None:
    write(
        tmp_path / "model.py",
        "from pydantic import BaseModel\n"
        "class User(BaseModel):\n"
        "    id: int\n"
        "    name: str\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["python"])
    models = {m["name"]: m for m in result["data_models"]}
    assert models["User"]["kind"] == "pydantic"
    assert {f["name"]: f["type"] for f in models["User"]["fields"]} == {
        "id": "int",
        "name": "str",
    }


def test_csharp_record_model(tmp_path: Path) -> None:
    write(
        tmp_path / "Order.cs",
        "namespace App;\n" "public record Order(string Id, int Total);\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["csharp"])
    models = {m["name"]: m for m in result["data_models"]}
    assert models["Order"]["kind"] == "record"


def test_java_class_model(tmp_path: Path) -> None:
    write(
        tmp_path / "Order.java",
        "public class Order {\n" "    private String id;\n" "    private int total;\n" "}\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["java"])
    models = {m["name"]: m for m in result["data_models"]}
    assert {f["name"]: f["type"] for f in models["Order"]["fields"]} == {
        "id": "String",
        "total": "int",
    }


def test_ts_interface_model(tmp_path: Path) -> None:
    write(
        tmp_path / "types.ts",
        "export interface Order {\n" "    id: string;\n" "    total: number;\n" "}\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["typescript"])
    models = {m["name"]: m for m in result["data_models"]}
    assert models["Order"]["kind"] == "interface"
    assert {f["name"]: f["type"] for f in models["Order"]["fields"]} == {
        "id": "string",
        "total": "number",
    }


def test_cpp_struct_model(tmp_path: Path) -> None:
    write(
        tmp_path / "model.hpp",
        "struct User {\n" "    int id;\n" "    std::string name;\n" "};\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["cpp"])
    models = {m["name"]: m for m in result["data_models"]}
    assert models["User"]["kind"] == "struct"
    assert {f["name"] for f in models["User"]["fields"]} == {"id", "name"}


def test_schema_data_models_from_openapi_grpc_graphql() -> None:
    from archdiscovery.pipeline.schema_datamodel import extract_schema_data_models

    models = extract_schema_data_models(
        [
            {
                "kind": "openapi",
                "name": "openapi.yaml",
                "spec": {
                    "components": {
                        "schemas": {
                            "User": {
                                "type": "object",
                                "properties": {
                                    "id": {"type": "string"},
                                    "profile": {"$ref": "#/components/schemas/Profile"},
                                },
                            },
                            "Profile": {
                                "type": "object",
                                "properties": {"name": {"type": "string"}},
                            },
                        }
                    }
                },
            },
            {
                "kind": "grpc",
                "name": "a.proto",
                "spec": {
                    "messages": [
                        {
                            "name": "Order",
                            "fields": [
                                {"name": "id", "type": "string"},
                                {"name": "total", "type": "double"},
                            ],
                        }
                    ]
                },
            },
            {
                "kind": "graphql",
                "name": "s.graphql",
                "spec": {
                    "types": [
                        {
                            "kind": "type",
                            "name": "Product",
                            "fields": [
                                {"name": "id", "type": "ID"},
                                {"name": "title", "type": "String"},
                            ],
                        }
                    ]
                },
            },
        ]
    )

    by_name = {m["name"]: m for m in models}
    assert by_name["User"]["source"] == "openapi"
    assert by_name["User"]["confidence"] == "high"
    assert {f["name"]: f["type"] for f in by_name["User"]["fields"]} == {
        "id": "string",
        "profile": "Profile",
    }
    assert by_name["Order"]["source"] == "grpc"
    assert {f["name"] for f in by_name["Order"]["fields"]} == {"id", "total"}
    assert by_name["Product"]["source"] == "graphql"
    assert {f["name"] for f in by_name["Product"]["fields"]} == {"id", "title"}


def test_data_model_links_from_openapi_and_grpc() -> None:
    from archdiscovery.pipeline.schema_datamodel import extract_data_model_links

    links = extract_data_model_links(
        [
            {
                "kind": "openapi",
                "name": "openapi.yaml",
                "spec": {
                    "paths": {
                        "/users": {
                            "post": {
                                "requestBody": {
                                    "content": {
                                        "application/json": {
                                            "schema": {"$ref": "#/components/schemas/User"}
                                        }
                                    }
                                },
                                "responses": {
                                    "200": {
                                        "content": {
                                            "application/json": {
                                                "schema": {"$ref": "#/components/schemas/User"}
                                            }
                                        }
                                    }
                                },
                            }
                        }
                    }
                },
            },
            {
                "kind": "grpc",
                "name": "a.proto",
                "spec": {
                    "services": [
                        {
                            "name": "OrderService",
                            "rpcs": [
                                {"name": "GetOrder", "request": "OrderId", "response": "Order"}
                            ],
                        }
                    ]
                },
            },
        ]
    )

    assert links == [
        {"operation": "POST /users", "request": "User", "response": "User", "source": "openapi"},
        {
            "operation": "OrderService.GetOrder",
            "request": "OrderId",
            "response": "Order",
            "source": "grpc",
        },
    ]


def test_openapi_links_handle_int_response_status() -> None:
    from archdiscovery.pipeline.schema_datamodel import extract_data_model_links

    links = extract_data_model_links(
        [
            {
                "kind": "openapi",
                "name": "openapi.yaml",
                "spec": {
                    "paths": {
                        "/auth": {
                            "post": {
                                "requestBody": {
                                    "content": {
                                        "application/json": {
                                            "schema": {
                                                "$ref": "#/components/schemas/AuthCredentials"
                                            }
                                        }
                                    }
                                },
                                "responses": {
                                    200: {
                                        "content": {
                                            "application/json": {
                                                "schema": {"$ref": "#/components/schemas/AuthToken"}
                                            }
                                        }
                                    },
                                    400: {"description": "bad"},
                                },
                            }
                        }
                    }
                },
            }
        ]
    )
    assert links == [
        {
            "operation": "POST /auth",
            "request": "AuthCredentials",
            "response": "AuthToken",
            "source": "openapi",
        }
    ]
