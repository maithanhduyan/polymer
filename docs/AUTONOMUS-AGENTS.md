Dưới đây là một kiến trúc thực tế để dùng **RabbitMQ (Docker)** + **ChromaDB (Docker)** trong **Visual Studio Code** nhằm xây dựng hệ thống **AI Agents có ký ức dài hạn và giao tiếp với nhau qua event bus**, mô phỏng một công ty phần mềm thật.

---

# I. Kiến trúc tổng thể

### 🎯 Mục tiêu

* Mỗi Agent đóng vai trò như một phòng ban:

  * 🧑‍💻 Developer Agent
  * 🧪 QA Agent
  * 📊 Product Owner Agent
  * 🏗️ Architect Agent
* Giao tiếp thông qua **Event Bus (RabbitMQ)**
* Lưu ký ức dài hạn vào **ChromaDB**
* Chạy tất cả bằng Docker
* Điều khiển từ VSCode

---

# II. Kiến trúc hệ thống

```
                +------------------+
                |   Product Agent  |
                +--------+---------+
                         |
                         v
                +------------------+
                |   RabbitMQ       |  <-- Event Bus
                +--------+---------+
                         |
        ----------------------------------------
        |                  |                  |
        v                  v                  v
+--------------+   +---------------+   +--------------+
| Dev Agent    |   | QA Agent      |   | Architect    |
+------+-------+   +-------+-------+   +------+-------+
       |                   |                  |
       ----------------------------------------
                         |
                         v
                 +----------------+
                 |  ChromaDB      | <-- Memory
                 +----------------+
```

---

# III. Setup Docker

## 1️⃣ Docker Compose

Tạo file `docker-compose.yml`

```yaml
version: "3.9"

services:
  rabbitmq:
    image: rabbitmq:3-management
    ports:
      - "5672:5672"
      - "15672:15672"

  chromadb:
    image: chromadb/chroma
    ports:
      - "8000:8000"
    environment:
      - IS_PERSISTENT=TRUE
      - PERSIST_DIRECTORY=/chroma/data
    volumes:
      - chroma-data:/chroma/data

volumes:
  chroma-data:
```

Chạy:

```bash
docker-compose up -d
```

RabbitMQ UI:

```
http://localhost:15672
guest / guest
```

---

# IV. Event Bus với RabbitMQ

Cài Python lib:

```bash
pip install pika chromadb openai
```

## 1️⃣ Publisher (Agent gửi sự kiện)

```python
import pika
import json

def publish_event(event_type, payload):
    connection = pika.BlockingConnection(
        pika.ConnectionParameters('localhost')
    )
    channel = connection.channel()

    channel.exchange_declare(exchange='ai_company', exchange_type='topic')

    channel.basic_publish(
        exchange='ai_company',
        routing_key=event_type,
        body=json.dumps(payload)
    )

    connection.close()
```

---

## 2️⃣ Subscriber (Agent nhận sự kiện)

```python
def start_agent(agent_name, routing_key):
    connection = pika.BlockingConnection(
        pika.ConnectionParameters('localhost')
    )
    channel = connection.channel()

    channel.exchange_declare(exchange='ai_company', exchange_type='topic')
    result = channel.queue_declare('', exclusive=True)
    queue_name = result.method.queue

    channel.queue_bind(
        exchange='ai_company',
        queue=queue_name,
        routing_key=routing_key
    )

    def callback(ch, method, properties, body):
        print(f"[{agent_name}] Received:", body)

    channel.basic_consume(
        queue=queue_name,
        on_message_callback=callback,
        auto_ack=True
    )

    channel.start_consuming()
```

---

# V. Ký ức dài hạn với ChromaDB

## 1️⃣ Kết nối ChromaDB (HTTP mode)

```python
import chromadb

client = chromadb.HttpClient(host="localhost", port=8000)

collection = client.get_or_create_collection("company_memory")
```

---

## 2️⃣ Lưu ký ức

```python
def save_memory(agent_name, text):
    collection.add(
        documents=[text],
        metadatas=[{"agent": agent_name}],
        ids=[f"{agent_name}-{hash(text)}"]
    )
```

---

## 3️⃣ Truy xuất ký ức

```python
def recall_memory(query):
    results = collection.query(
        query_texts=[query],
        n_results=5
    )
    return results
```

---

# VI. Kết hợp: Agent có ký ức + giao tiếp

Ví dụ Developer Agent:

```python
def dev_agent_callback(ch, method, properties, body):
    message = body.decode()

    memories = recall_memory(message)

    response = f"""
    Based on memory:
    {memories}

    Implementing feature: {message}
    """

    save_memory("dev", response)

    publish_event("qa.review", {
        "from": "dev",
        "content": response
    })
```

---

# VII. Mô phỏng một công ty phần mềm

## 🔁 Luồng làm việc

1. Product Agent gửi:

   ```
   feature.request
   ```
2. Architect nhận → thiết kế → gửi:

   ```
   architecture.ready
   ```
3. Dev nhận → code → gửi:

   ```
   qa.review
   ```
4. QA test → gửi:

   ```
   bug.report
   ```
5. Dev fix → gửi:

   ```
   release.ready
   ```

RabbitMQ routing key ví dụ:

```
feature.*
qa.*
bug.*
release.*
```

---

# VIII. Tổ chức project trong VSCode

```
ai-company/
│
├── docker-compose.yml
├── agents/
│   ├── product_agent.py
│   ├── architect_agent.py
│   ├── dev_agent.py
│   ├── qa_agent.py
│
├── memory/
│   └── chroma_client.py
│
└── bus/
    └── event_bus.py
```

Chạy mỗi agent trong terminal riêng trong VSCode.

---

# IX. Mở rộng nâng cao (Production-like)

### 1️⃣ Thêm Redis cache

### 2️⃣ Thêm Postgres lưu audit log

### 3️⃣ Thêm Vector Embedding Model riêng

### 4️⃣ Thêm Agent Manager

### 5️⃣ Thêm Workflow Orchestrator

---

# X. Thiết kế nâng cao: Company Brain

Bạn có thể thêm:

* 🧠 Global Knowledge Base (Chroma)
* 📜 Policy Engine
* 🎯 Goal Planner Agent
* 🧩 Task Decomposition Agent
* 📊 Sprint Planning Agent

---

# XI. Tư duy quan trọng

### RabbitMQ = Hệ thần kinh

### ChromaDB = Trí nhớ dài hạn

### Agent = Nhân viên

### Routing key = Email nội bộ

### Exchange = Văn phòng trung tâm

---

# XII. Best Practices

✔ Dùng topic exchange
✔ Mỗi Agent có namespace riêng
✔ Memory nên tách collection theo role
✔ Không block callback quá lâu
✔ Lưu toàn bộ hội thoại vào Chroma

---

# XIII. Kết quả bạn đạt được

Bạn sẽ có:

* Hệ multi-agent tự tổ chức
* Có memory dài hạn
* Giao tiếp async
* Mô phỏng công ty phần mềm
* Có thể mở rộng thành AI autonomous dev team

---

Nếu bạn muốn, mình có thể:

* Viết full boilerplate project hoàn chỉnh
* Thiết kế kiến trúc production-grade
* Tích hợp LLM thực tế
* Thêm cơ chế conflict resolution giữa agents
* Hoặc thiết kế thành một framework reusable

Bạn muốn đi theo hướng nghiên cứu hay build startup thực tế?
