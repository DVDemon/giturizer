"""S1: модель данных из декларативных схем (OpenAPI/gRPC/GraphQL)."""

from __future__ import annotations

from typing import Any


def _ref_name(ref: str) -> str:
    return ref.rsplit("/", 1)[-1]


def _prop_type(prop: dict[str, Any]) -> str:
    if not isinstance(prop, dict):
        return str(prop)
    if "$ref" in prop:
        return _ref_name(str(prop["$ref"]))
    if prop.get("type") == "array":
        items = prop.get("items") or {}
        if isinstance(items, dict) and "$ref" in items:
            return f"[{_ref_name(str(items['$ref']))}]"
        return f"[{items.get('type', 'object') if isinstance(items, dict) else 'object'}]"
    return str(prop.get("type") or "object")


def _openapi_fields(schema: dict[str, Any]) -> list[dict[str, Any]]:
    if not isinstance(schema, dict):
        return []
    properties: dict[str, Any] = {}
    for item in schema.get("allOf") or []:
        if isinstance(item, dict):
            properties.update(item.get("properties") or {})
    properties.update(schema.get("properties") or {})
    return [{"name": name, "type": _prop_type(prop)} for name, prop in properties.items()]


def _openapi_models(spec: dict[str, Any], name: str) -> list[dict[str, Any]]:
    schemas = spec.get("components", {}).get("schemas") or {}
    result: list[dict[str, Any]] = []
    for schema_name, schema in schemas.items():
        if not isinstance(schema, dict):
            continue
        result.append(
            {
                "name": str(schema_name),
                "kind": "schema",
                "language": None,
                "file": name,
                "line": 0,
                "source": "openapi",
                "confidence": "high",
                "fields": _openapi_fields(schema),
            }
        )
    return result


def _grpc_models(spec: dict[str, Any], name: str) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for message in spec.get("messages") or []:
        result.append(
            {
                "name": str(message.get("name")),
                "kind": "message",
                "language": None,
                "file": name,
                "line": 0,
                "source": "grpc",
                "confidence": "high",
                "fields": [
                    {"name": f.get("name"), "type": f.get("type")}
                    for f in message.get("fields") or []
                ],
            }
        )
    return result


def _graphql_models(spec: dict[str, Any], name: str) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for type_entry in spec.get("types") or []:
        kind = str(type_entry.get("kind"))
        if kind in {"scalar", "directive", "union", "enum"}:
            continue
        result.append(
            {
                "name": str(type_entry.get("name")),
                "kind": kind or "type",
                "language": None,
                "file": name,
                "line": 0,
                "source": "graphql",
                "confidence": "high",
                "fields": [
                    {"name": f.get("name"), "type": f.get("type")}
                    for f in type_entry.get("fields") or []
                ],
            }
        )
    return result


def extract_schema_data_models(api_specs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """S1: сущности из декларативных схем."""
    models: list[dict[str, Any]] = []
    for item in api_specs:
        spec = item.get("spec") or {}
        name = str(item.get("name") or "")
        kind = item.get("kind")
        if kind == "openapi":
            models.extend(_openapi_models(spec, name))
        elif kind == "grpc":
            models.extend(_grpc_models(spec, name))
        elif kind == "graphql":
            models.extend(_graphql_models(spec, name))
    return models


_HTTP_METHODS = {"get", "post", "put", "delete", "patch", "head", "options"}


def _schema_ref(schema: Any) -> str | None:
    if not isinstance(schema, dict):
        return None
    if "$ref" in schema:
        return _ref_name(str(schema["$ref"]))
    if schema.get("type") == "array":
        items = schema.get("items") or {}
        if isinstance(items, dict) and "$ref" in items:
            return f"[{_ref_name(str(items['$ref']))}]"
        return None
    if schema.get("type") == "object":
        return "object"
    return None


def _body_ref(body: Any) -> str | None:
    if not isinstance(body, dict):
        return None
    content = body.get("content") or {}
    for media in ("application/json", "*/*"):
        media_item = content.get(media) or {}
        if isinstance(media_item, dict):
            ref = _schema_ref(media_item.get("schema"))
            if ref:
                return ref
    return None


def _response_ref(responses: Any) -> str | None:
    if not isinstance(responses, dict):
        return None
    for status in sorted(responses, key=str):
        if not str(status).startswith("2"):
            continue
        ref = _body_ref(responses[status])
        if ref:
            return ref
    return None


def _openapi_links(spec: dict[str, Any]) -> list[dict[str, Any]]:
    links: list[dict[str, Any]] = []
    for path, item in (spec.get("paths") or {}).items():
        if not isinstance(item, dict):
            continue
        for method, operation in item.items():
            if method.lower() not in _HTTP_METHODS or not isinstance(operation, dict):
                continue
            request = _body_ref(operation.get("requestBody"))
            response = _response_ref(operation.get("responses"))
            if request or response:
                links.append(
                    {
                        "operation": f"{method.upper()} {path}",
                        "request": request,
                        "response": response,
                        "source": "openapi",
                    }
                )
    return links


def _grpc_links(spec: dict[str, Any]) -> list[dict[str, Any]]:
    links: list[dict[str, Any]] = []
    for service in spec.get("services") or []:
        for rpc in service.get("rpcs") or []:
            links.append(
                {
                    "operation": f"{service.get('name')}.{rpc.get('name')}",
                    "request": rpc.get("request"),
                    "response": rpc.get("response"),
                    "source": "grpc",
                }
            )
    return links


def extract_data_model_links(api_specs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Привязка операций к request/response типам из схем."""
    links: list[dict[str, Any]] = []
    for item in api_specs:
        spec = item.get("spec") or {}
        kind = item.get("kind")
        if kind == "openapi":
            links.extend(_openapi_links(spec))
        elif kind == "grpc":
            links.extend(_grpc_links(spec))
    return links
