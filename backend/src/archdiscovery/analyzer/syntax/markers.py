"""Маркеры HTTP-клиентов, внешних систем и MQ-консьюмеров по языкам/фреймворкам."""

from __future__ import annotations

import re

# Подстроки в callee, означающие исходящий HTTP-вызов.
HTTP_CLIENT_MARKERS: tuple[str, ...] = (
    # Python
    "requests",
    "httpx",
    "aiohttp",
    "urllib3",
    "urllib.request",
    "tornado.httpclient",
    "treq",
    "grequests",
    # Node / TypeScript
    "axios",
    "fetch",
    "got",
    "node-fetch",
    "undici",
    "superagent",
    "ky",
    "http.request",
    "https.request",
    # Java
    "resttemplate",
    "webclient",
    "okhttp",
    "httpclient",
    "feign",
    "retrofit",
    "restclient",
    "asynchttpclient",
    "unirest",
    "java.net.http",
    # C#
    "restsharp",
    "webrequest",
    "httpwebrequest",
    "flurl",
    "refit",
    "getasync",
    "postasync",
    "putasync",
    "deleteasync",
    "sendasync",
    "getstringasync",
    "postasjsonasync",
    # Go
    "http.get",
    "http.post",
    "http.client",
    "resty",
    "gorequest",
    "sling",
    # C / C++
    "curl",
    "curl_easy_perform",
    "cpprest",
    "httplib",
    "poco::net::httpclientsession",
    "cpr::",
    "cprget",
)

# kind -> regex по callee, target-классам и импортам.
EXTERNAL_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    (
        "redis",
        re.compile(
            r"(?i)(redis|jedis|lettuce|redisson|ioredis|go-redis|stackexchange\.redis|valkey)"
        ),
    ),
    ("mongodb", re.compile(r"(?i)(mongo|mongotemplate|mongoose|mongoengine|mongodb)")),
    ("neo4j", re.compile(r"(?i)(neo4j|org\.neo4j|cypher|janusgraph|arangodb)")),
    ("elasticsearch", re.compile(r"(?i)(elasticsearch|opensearch|meilisearch|solr)")),
    ("rabbitmq", re.compile(r"(?i)(rabbit|pika|amqp|rabbittemplate|amqplib|amqp091|amqp10)")),
    ("kafka", re.compile(r"(?i)(kafka|kafkatemplate|confluent|kafkajs|sarama|franz-go|kafka-go)")),
    ("jms", re.compile(r"(?i)(jms|activemq|ibmmq|ibm.?mq|artemis|jmslistener|jmstemplate)")),
    ("nats", re.compile(r"(?i)(nats|stan\.|nats\.connect)")),
    ("sqs", re.compile(r"(?i)(amazonsqs|\bsqs\b)")),
    ("pubsub", re.compile(r"(?i)(pubsub|google\.cloud\.pubsub|azureservicebus|servicebus)")),
    ("memcached", re.compile(r"(?i)(memcache|memcached|pymemcache|aiomcache)")),
    ("postgresql", re.compile(r"(?i)(postgres|psycopg|asyncpg|jdbc|jdbctemplate|r2dbc|pgx)")),
    ("s3", re.compile(r"(?i)(\bs3\b|boto3|aws-sdk/client-s3|minio|gcs|azure.?blob|blobstorage)")),
    (
        "database",
        re.compile(
            r"(?i)(sqlalchemy|datasource|repository|mybatis|hibernate|dbcontext|entityframework|gorm|sqlx|database/sql|peewee|drizzle|knex|sequelize|prisma|typeorm|sqlserver|mysql|sqlite|oracle|mssql|mariadb|cassandra|dynamodb|cosmos)"
        ),
    ),
)

# Методы, которые считаются внешними только при наличии соответствующего импорта.
GENERIC_EXTERNAL_METHODS: dict[str, set[str]] = {
    "execute": {"postgresql", "database"},
    "query": {"postgresql", "database"},
    "queryForObject": {"postgresql", "database"},
    "commit": {"postgresql", "database"},
    "add": {"postgresql", "database"},
    "refresh": {"postgresql", "database"},
    "flush": {"postgresql", "database"},
    "fetchone": {"postgresql", "database"},
    "fetchall": {"postgresql", "database"},
    "get": {"redis", "memcached"},
    "set": {"redis", "memcached"},
    "hget": {"redis"},
    "hset": {"redis"},
    "xadd": {"redis"},
    "xread": {"redis"},
    "put_object": {"s3"},
    "get_object": {"s3"},
    "upload": {"s3"},
    "run": {"neo4j"},
    "send": {"kafka", "nats", "sqs"},
    "send_message": {"kafka", "pubsub"},
    "publish": {"rabbitmq", "kafka", "pubsub", "nats"},
    "basic_publish": {"rabbitmq"},
    "consume": {"kafka", "rabbitmq", "jms"},
    "poll": {"kafka", "jms", "sqs"},
    "receive": {"jms", "rabbitmq", "sqs"},
    "sendMessage": {"sqs", "jms"},
    "basic_consume": {"rabbitmq"},
}

# Аннотации/декораторы, означающие MQ-консьюмера (старт цепочки).
CONSUMER_ANNOTATION_RE = re.compile(
    r"@(?:[A-Za-z_]\w*\.)?(RabbitListener|KafkaListener|JmsListener|StreamListener|"
    r"EventPattern|MessagePattern|shared_task|celery\.task|app\.task)\b",
    re.IGNORECASE,
)
CONSUMER_KIND_BY_ANNOTATION = {
    "rabbitlistener": "rabbitmq",
    "kafkalistener": "kafka",
    "jmslistener": "jms",
    "streamlistener": "rabbitmq",
    "eventpattern": "mq",
    "messagepattern": "mq",
    "shared_task": "celery",
    "celery.task": "celery",
    "app.task": "celery",
}

# Приёмники, которые могут означать Redis/Memcached-клиент (для generic get/set/...).
CACHE_RECEIVER_RE = re.compile(
    r"(?i)(redis|valkey|jedis|lettuce|redisson|redistemplate|stringredistemplate"
    r"|redisclient|redisops|valueops|memcache|memcached|pymemcache|aiomcache)"
)


# Рекомендуемая последовательность: сначала специфичные, потом общие.
__all__ = [
    "HTTP_CLIENT_MARKERS",
    "EXTERNAL_PATTERNS",
    "GENERIC_EXTERNAL_METHODS",
    "CONSUMER_ANNOTATION_RE",
    "CONSUMER_KIND_BY_ANNOTATION",
    "CACHE_RECEIVER_RE",
]
