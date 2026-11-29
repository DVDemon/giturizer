from pathlib import Path

from archdiscovery.analyzer.syntax.analyze import analyze_syntax


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def test_userver_handler_is_entry_point(tmp_path: Path) -> None:
    write(
        tmp_path / "handler_hello.cpp",
        "#include <userver/server/handlers/http_handler_json_base.hpp>\n"
        "class HandlerHello final : public server::handlers::HttpHandlerJsonBase {\n"
        "public:\n"
        '    static constexpr std::string_view kName = "handler-hello";\n'
        "    using server::handlers::HttpHandlerJsonBase::HttpHandlerJsonBase;\n"
        "    std::string HandleRequestThrow(const server::http::HttpRequest& request, server::request::RequestContext&) const override {\n"
        "        return store_.createUser();\n"
        "    }\n"
        "    PostgresStore& store_;\n"
        "};\n"
        "class PostgresStore { public: void createUser() {} };\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["cpp"])
    handlers = [h for h in result["handlers"] if h["framework"] == "userver"]
    assert handlers, result["handlers"]
    handler = handlers[0]
    assert handler["method"] == "ANY"
    assert handler["path"] == "/handler-hello"
    assert handler["handler"]["symbol"] == "HandleRequestThrow"
    assert handler["handler"]["class"] == "HandlerHello"


def test_boost_asio_handler_is_entry_point(tmp_path: Path) -> None:
    write(
        tmp_path / "server.cpp",
        "#include <boost/beast/http.hpp>\n"
        "namespace http = boost::beast::http;\n"
        "http::response<http::string_body> handle_request(http::request<http::string_body>&& req) {\n"
        "    http::response<http::string_body> res{http::status::ok, req.version()};\n"
        '    res.body() = "ok";\n'
        "    return res;\n"
        "}\n",
    )
    result = analyze_syntax(tmp_path, tmp_path / "syntax.json", languages=["cpp"])
    handlers = [h for h in result["handlers"] if h["framework"] == "boost::asio"]
    assert handlers, result["handlers"]
    assert handlers[0]["method"] == "ANY"
    assert handlers[0]["path"] == "/"
    assert handlers[0]["handler"]["symbol"] == "handle_request"
