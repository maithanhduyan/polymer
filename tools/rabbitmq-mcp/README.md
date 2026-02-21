# RabbitMQ MCP Server

MCP (Model Context Protocol) server cho RabbitMQ — cho phép các AI Agents kết nối và giao tiếp qua event bus.

## Architecture

```
Agent (Copilot) ──stdio──→ MCP Server ──AMQP──→ RabbitMQ
                                │
                                └──HTTP──→ Management API (port 15672)
```

## Tools

### Exchange Management
| Tool | Mô tả |
|------|--------|
| `rabbitmq_create_exchange` | Tạo exchange (topic/direct/fanout/headers) |
| `rabbitmq_delete_exchange` | Xóa exchange |
| `rabbitmq_list_exchanges` | Liệt kê tất cả exchanges |

### Queue Management
| Tool | Mô tả |
|------|--------|
| `rabbitmq_create_queue` | Tạo queue với DLX, TTL, max-length |
| `rabbitmq_bind_queue` | Bind queue vào exchange với routing key |
| `rabbitmq_unbind_queue` | Unbind queue khỏi exchange |
| `rabbitmq_delete_queue` | Xóa queue |
| `rabbitmq_purge_queue` | Xóa toàn bộ messages trong queue |
| `rabbitmq_list_queues` | Liệt kê queues + message counts |
| `rabbitmq_get_queue_info` | Chi tiết queue + bindings |

### Messaging
| Tool | Mô tả |
|------|--------|
| `rabbitmq_publish` | Publish message tới exchange/routing key |
| `rabbitmq_send_to_queue` | Gửi trực tiếp tới queue |
| `rabbitmq_consume` | Đọc + ack messages từ queue |
| `rabbitmq_peek` | Xem messages mà không xóa |

### Broker Management
| Tool | Mô tả |
|------|--------|
| `rabbitmq_overview` | Tổng quan broker (version, stats) |
| `rabbitmq_health_check` | Kiểm tra sức khỏe broker |
| `rabbitmq_list_connections` | Liệt kê connections |
| `rabbitmq_list_vhosts` | Liệt kê virtual hosts |
| `rabbitmq_configure` | Thay đổi connection config |

### Agent Workflow (High-level)
| Tool | Mô tả |
|------|--------|
| `rabbitmq_setup_agent_infra` | One-click setup toàn bộ Agent infrastructure |
| `rabbitmq_agent_send` | Gửi event như một Agent (có metadata) |
| `rabbitmq_agent_receive` | Đọc events pending cho Agent |
| `rabbitmq_agent_workflow_status` | Xem trạng thái pipeline |

## Agent Workflow

```
Product ──feature.request──→ Architect
Architect ──architecture.ready──→ Dev
Dev ──qa.review──→ QA
QA ──bug.report──→ Dev  (hoặc)
QA ──release.ready──→ DevOps
PM ──listens to #──→ (everything)
```

## Cách chạy

### Local (bun)
```bash
cd tools/rabbitmq-mcp
bun install
bun run start
```

### Docker
```bash
docker build -t rabbitmq-mcp .
docker run -i --rm \
  -e RABBITMQ_URL=amqp://guest:guest@host.docker.internal:5672 \
  -e RABBITMQ_MANAGEMENT_URL=http://host.docker.internal:15672 \
  rabbitmq-mcp
```

## Environment Variables

| Variable | Default | Mô tả |
|----------|---------|--------|
| `RABBITMQ_URL` | `amqp://guest:guest@localhost:5672` | AMQP connection URL |
| `RABBITMQ_MANAGEMENT_URL` | `http://localhost:15672` | Management API URL |
| `RABBITMQ_USER` | `guest` | Management API username |
| `RABBITMQ_PASSWORD` | `guest` | Management API password |
