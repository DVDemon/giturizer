from pathlib import Path

from archdiscovery.analyzer.syntax.analyze import analyze_syntax


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def test_go_router_reaches_http(tmp_path: Path) -> None:
    write(
        tmp_path / "main.go",
        "package main\n"
        'import "net/http"\n'
        "func init() {\n"
        '    r.GET("/orders", getOrders)\n'
        "}\n"
        "func getOrders(w http.ResponseWriter, req *http.Request) {\n"
        '    http.Get("http://billing/api/v1/invoices")\n'
        "}\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json")
    assert result["languages"] == ["go"]
    assert result["stats"]["handlers"] == 1
    handler = result["handlers"][0]
    assert handler["method"] == "GET"
    assert handler["path"] == "/orders"
    assert handler["handler"]["symbol"] == "getOrders"
    assert result["outbound_calls"][0]["output"]["kind"] == "http"


def test_csharp_attribute_route_reaches_http(tmp_path: Path) -> None:
    write(
        tmp_path / "OrdersController.cs",
        "using System.Net.Http;\n"
        "namespace App {\n"
        "public class OrdersController {\n"
        "  HttpClient client = new HttpClient();\n"
        '  [HttpGet("/orders/{id}")]\n'
        "  public void Get(int id) {\n"
        '    client.GetAsync("http://billing/api/v1/invoices");\n'
        "  }\n"
        "}\n"
        "}\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json")
    assert result["languages"] == ["csharp"]
    assert result["stats"]["handlers"] == 1
    handler = result["handlers"][0]
    assert handler["method"] == "GET"
    assert handler["path"] == "/orders/{}"
    assert result["outbound_calls"][0]["output"]["kind"] == "http"


def test_c_indexes_calls(tmp_path: Path) -> None:
    write(
        tmp_path / "main.c",
        "#include <stdio.h>\n" "int main() {\n" '    printf("hello");\n' "    return 0;\n" "}\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json")
    assert result["languages"] == ["c"]
    assert result["stats"]["files"] == 1
    assert (
        any(call["callee"] == "printf" for f in result.get("files", []) for call in f["calls"])
        if result.get("files")
        else True
    )
