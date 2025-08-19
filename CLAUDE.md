# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MySQL MCP Server - A Model Context Protocol server providing readonly MySQL database operations for AI agents with support for multiple database servers. Built as an npm package that can be installed locally and integrated with Claude Desktop.

## Development Commands

```bash
# Install dependencies
npm install

# Start the server (for testing)
npm start

# Run the server directly
node server.js
```

## Architecture

### Core Components

**server.js** - Main MCP server implementation
- `MySQLMCPServer` class handles all database operations and MCP protocol
- Uses StdioServerTransport for communication with Claude Desktop
- Multi-server connection management via `Map` structures:
  - `this.servers` - Stores server configurations loaded from environment
  - `this.connections` - Stores active MySQL connections per server
- Lazy connection pattern - connects to MySQL only when first tool is called
- All database operations are wrapped with security checks to ensure readonly access

### Multi-Server Architecture

- `loadServerConfigs()` method (server.js:31-69) handles two configuration modes:
  1. **Multiple servers via MYSQL_SERVERS** - JSON object with named server configurations
  2. **Single server via MYSQL_* vars** - Backward compatible, creates 'default' server
- Each server maintains independent connection with its own database context
- Server selection via optional `server` parameter in all tool calls (defaults to 'default')

### Available MCP Tools

1. **list_servers** - Shows all configured MySQL servers and connection status
2. **list_tables** - Returns all tables in the database (accepts `server` param)
3. **describe_table** - Shows table structure with columns, types, keys (accepts `server` param)
4. **query** - Executes SELECT queries only (accepts `server` param)
5. **show_databases** - Lists all accessible databases (accepts `server` param)
6. **use_database** - Switches active database on a server (accepts `server` param)

### Security Model

- Query validation in `executeQuery()` method (server.js:310-315) enforces readonly operations
- Table name validation in `describeTable()` (server.js:276-279) prevents SQL injection
- Database name validation in `useDatabase()` (server.js:369-372) prevents injection
- Connection uses environment variables for credentials - never hardcoded

## Configuration

### Multiple Servers Mode
Set `MYSQL_SERVERS` environment variable with JSON object:
```json
{
  "production": { "host": "...", "port": 3306, "user": "...", "password": "...", "database": "..." },
  "staging": { "host": "...", "port": 3306, "user": "...", "password": "...", "database": "..." }
}
```

### Single Server Mode (Backward Compatible)
Environment variables:
- `MYSQL_HOST` (default: localhost)
- `MYSQL_PORT` (default: 3306)
- `MYSQL_USER` (default: root)
- `MYSQL_PASSWORD` (required)
- `MYSQL_DATABASE` (required)

## Integration Points

### Claude Desktop
Configure in `claude_desktop_config.json`:
- Use `"command": "mysql-mcp"` after npm global install
- Or `"command": "node", "args": ["path/to/server.js"]` for local usage
- Pass `MYSQL_SERVERS` as stringified JSON or individual `MYSQL_*` vars via `env` object

### As npm Package
- Package is configured with `"type": "module"` for ES6 imports
- Binary exposed as `mysql-mcp` via package.json `bin` field
- Requires Node.js >= 18.0.0