# MySQL MCP Server Installation Guide

This guide will walk you through installing and configuring the MySQL MCP server in your Claude Desktop application.

## Prerequisites

- Claude Desktop installed on your machine
- Node.js version 18 or higher
- Access to a MySQL database server

## Installation Methods

### Method 1: Using Claude MCP Add Command (Recommended)

1. **Open Claude Desktop** and navigate to any project

2. **Run the MCP add command**:
   ```
   claude mcp add /Users/adralessaturino/ai_projects/mcps/mysql-mcp
   ```
   
   Or if you've published it to npm:
   ```
   claude mcp add mysql-mcp
   ```

3. **Configure your database connection** when prompted

### Method 2: Manual Installation

1. **Clone or download this repository** to your local machine:
   ```bash
   git clone <repository-url> ~/mysql-mcp
   cd ~/mysql-mcp
   npm install
   ```

2. **Locate your Claude Desktop configuration file**:
   - **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
   - **Linux**: `~/.config/Claude/claude_desktop_config.json`

3. **Edit the configuration file** and add the MySQL MCP server:

## Configuration Examples

### Single Database Server

```json
{
  "mcpServers": {
    "mysql": {
      "command": "node",
      "args": ["/path/to/mysql-mcp/server.js"],
      "env": {
        "MYSQL_HOST": "localhost",
        "MYSQL_PORT": "3306",
        "MYSQL_USER": "your_username",
        "MYSQL_PASSWORD": "your_password",
        "MYSQL_DATABASE": "your_database"
      }
    }
  }
}
```

### Multiple Database Servers

```json
{
  "mcpServers": {
    "mysql": {
      "command": "node",
      "args": ["/path/to/mysql-mcp/server.js"],
      "env": {
        "MYSQL_SERVERS": "{\"production\":{\"host\":\"prod.example.com\",\"port\":3306,\"user\":\"prod_user\",\"password\":\"prod_pass\",\"database\":\"prod_db\"},\"staging\":{\"host\":\"staging.example.com\",\"port\":3306,\"user\":\"stage_user\",\"password\":\"stage_pass\",\"database\":\"stage_db\"},\"local\":{\"host\":\"localhost\",\"port\":3306,\"user\":\"root\",\"password\":\"localpass\",\"database\":\"test_db\"}}"
      }
    }
  }
}
```

## Step-by-Step Setup

### Step 1: Prepare Your Database Credentials

Gather the following information for each database you want to connect:
- **Host**: Database server address (e.g., localhost, db.example.com)
- **Port**: MySQL port (usually 3306)
- **Username**: Your MySQL username
- **Password**: Your MySQL password
- **Database**: Default database name to connect to

### Step 2: Install the MCP Server

**Option A: Local Installation**
```bash
# Navigate to where you want to install
cd ~/projects

# Clone this repository (or download and extract)
git clone <repo-url> mysql-mcp
cd mysql-mcp

# Install dependencies
npm install
```

**Option B: Global npm Installation** (if published)
```bash
npm install -g mysql-mcp
```

### Step 3: Configure Claude Desktop

1. **Open the configuration file** in your text editor:
   ```bash
   # macOS
   open ~/Library/Application\ Support/Claude/claude_desktop_config.json
   
   # or use your preferred editor
   nano ~/Library/Application\ Support/Claude/claude_desktop_config.json
   ```

2. **Add the MySQL MCP configuration**:
   
   For a single server setup:
   ```json
   {
     "mcpServers": {
       "mysql": {
         "command": "node",
         "args": ["/Users/yourname/projects/mysql-mcp/server.js"],
         "env": {
           "MYSQL_HOST": "localhost",
           "MYSQL_PORT": "3306",
           "MYSQL_USER": "root",
           "MYSQL_PASSWORD": "yourpassword",
           "MYSQL_DATABASE": "mydatabase"
         }
       }
     }
   }
   ```

3. **Save the file** and **restart Claude Desktop**

### Step 4: Verify Installation

1. **Open Claude Desktop**
2. **Start a new conversation**
3. **Test the connection** by asking Claude:
   ```
   Can you list the MySQL servers available?
   ```
   
   Claude should respond with the configured servers using the `list_servers` tool.

## Using the MySQL MCP Server

Once installed, you can ask Claude to:

### Basic Operations
```
"Show me all tables in the database"
"Describe the structure of the users table"
"List all available databases"
"Switch to the analytics database"
```

### Running Queries
```
"Run this query: SELECT * FROM customers LIMIT 10"
"Show me the first 5 orders from today"
"Count how many products are in stock"
```

### Multiple Servers
```
"List tables on the production server"
"Query the staging database for user count"
"Show databases on the local server"
```

## Troubleshooting

### Common Issues

1. **"No MySQL servers configured"**
   - Check that your configuration file is saved correctly
   - Ensure the JSON is valid (no trailing commas, proper quotes)
   - Restart Claude Desktop after making changes

2. **"Connection refused"**
   - Verify MySQL server is running
   - Check firewall settings
   - Ensure the host and port are correct

3. **"Access denied"**
   - Double-check username and password
   - Verify user has permissions for the database
   - Check if user can connect from your host

4. **"Command not found"**
   - Ensure Node.js is installed: `node --version`
   - Check the path to server.js is correct
   - Verify the mysql-mcp folder exists at the specified path

### Testing Connection Outside Claude

You can test the MCP server directly:

```bash
# Navigate to the mysql-mcp directory
cd /path/to/mysql-mcp

# Set environment variables
export MYSQL_HOST=localhost
export MYSQL_PORT=3306
export MYSQL_USER=root
export MYSQL_PASSWORD=yourpassword
export MYSQL_DATABASE=testdb

# Run the server (it will wait for input)
node server.js
```

If it shows "MySQL MCP server running on stdio", the server is working.

## Security Considerations

1. **Never commit credentials** to version control
2. **Use read-only database users** when possible
3. **Restrict network access** to database servers
4. **Consider using SSH tunnels** for remote databases
5. **Rotate passwords regularly**

## Advanced Configuration

### Using Environment Variables File

Instead of hardcoding credentials, you can use a `.env` file:

1. Create a `.env` file in the mysql-mcp directory:
   ```
   MYSQL_HOST=localhost
   MYSQL_PORT=3306
   MYSQL_USER=myuser
   MYSQL_PASSWORD=mypassword
   MYSQL_DATABASE=mydb
   ```

2. Modify the Claude configuration to load from .env:
   ```json
   {
     "mcpServers": {
       "mysql": {
         "command": "bash",
         "args": ["-c", "cd /path/to/mysql-mcp && source .env && node server.js"]
       }
     }
   }
   ```

### Using with Docker MySQL

If your MySQL is running in Docker:

```json
{
  "mcpServers": {
    "mysql": {
      "command": "node",
      "args": ["/path/to/mysql-mcp/server.js"],
      "env": {
        "MYSQL_HOST": "host.docker.internal",
        "MYSQL_PORT": "3306",
        "MYSQL_USER": "root",
        "MYSQL_PASSWORD": "dockerpassword",
        "MYSQL_DATABASE": "dockerdb"
      }
    }
  }
}
```

## Getting Help

If you encounter issues:

1. Check the Claude Desktop logs
2. Verify your MySQL connection works with a regular client
3. Ensure all paths are absolute, not relative
4. Test with a simple single-server configuration first

## Next Steps

After successful installation:

1. Try basic queries to familiarize yourself with the tools
2. Set up multiple servers if needed
3. Create read-only MySQL users for better security
4. Explore using the MCP server in your development workflow

Remember: This MCP server only allows SELECT, SHOW, and DESCRIBE queries for safety. It cannot modify data.