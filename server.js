#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from "@modelcontextprotocol/sdk/types.js";
import mysql from "mysql2/promise";

class MySQLMCPServer {
  constructor() {
    this.server = new Server(
      {
        name: "mysql-mcp-server",
        version: "0.2.0",
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.connections = new Map();
    this.servers = this.loadServerConfigs();
    this.setupToolHandlers();
  }

  loadServerConfigs() {
    const servers = new Map();
    
    // Check for JSON configuration of multiple servers
    if (process.env.MYSQL_SERVERS) {
      try {
        const serversConfig = JSON.parse(process.env.MYSQL_SERVERS);
        for (const [name, config] of Object.entries(serversConfig)) {
          servers.set(name, {
            host: config.host || 'localhost',
            port: parseInt(config.port || '3306'),
            user: config.user || 'root',
            password: config.password || '',
            database: config.database || '',
          });
        }
        return servers;
      } catch (error) {
        console.error('Failed to parse MYSQL_SERVERS JSON:', error.message);
      }
    }
    
    // Fallback to single server configuration for backward compatibility
    if (process.env.MYSQL_HOST || process.env.MYSQL_USER) {
      servers.set('default', {
        host: process.env.MYSQL_HOST || 'localhost',
        port: parseInt(process.env.MYSQL_PORT || '3306'),
        user: process.env.MYSQL_USER || 'root',
        password: process.env.MYSQL_PASSWORD || '',
        database: process.env.MYSQL_DATABASE || '',
      });
    }
    
    if (servers.size === 0) {
      console.error('Warning: No MySQL servers configured. Set MYSQL_SERVERS or MYSQL_HOST environment variables.');
    }
    
    return servers;
  }

  async connect(serverName = 'default') {
    if (!this.servers.has(serverName)) {
      const available = Array.from(this.servers.keys());
      if (available.length === 0) {
        throw new McpError(
          ErrorCode.InvalidParams, 
          `I couldn't find any configured MySQL servers. Please set up the MYSQL_SERVERS environment variable with your database configurations.`
        );
      }
      throw new McpError(
        ErrorCode.InvalidParams, 
        `I couldn't find a server named '${serverName}'. The available servers are: ${available.join(', ')}. Please use one of these server names or configure additional servers.`
      );
    }
    
    if (!this.connections.has(serverName)) {
      const config = this.servers.get(serverName);
      
      try {
        const connection = await mysql.createConnection(config);
        this.connections.set(serverName, connection);
        console.error(`Successfully connected to MySQL server '${serverName}'`);
      } catch (error) {
        console.error(`Failed to connect to MySQL server '${serverName}':`, error.message);
        
        let helpMessage = `I couldn't connect to the MySQL server '${serverName}' at ${config.host}:${config.port}. `;
        
        if (error.message.includes('ECONNREFUSED')) {
          helpMessage += `The connection was refused - please check if the MySQL server is running and accessible.`;
        } else if (error.message.includes('Access denied')) {
          helpMessage += `Access was denied - please verify the username and password are correct.`;
        } else if (error.message.includes('Unknown database')) {
          helpMessage += `The database '${config.database}' doesn't exist - please create it first or use a different database.`;
        } else {
          helpMessage += `Error details: ${error.message}`;
        }
        
        throw new McpError(ErrorCode.InternalError, helpMessage);
      }
    }
    
    return this.connections.get(serverName);
  }

  setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: "list_servers",
          description: "List all configured MySQL servers",
          inputSchema: {
            type: "object",
            properties: {},
            required: [],
          },
        },
        {
          name: "list_tables",
          description: "List all tables in the database",
          inputSchema: {
            type: "object",
            properties: {
              server: {
                type: "string",
                description: "Server name (optional, defaults to 'default')",
              },
            },
            required: [],
          },
        },
        {
          name: "describe_table",
          description: "Describe the structure of a specific table",
          inputSchema: {
            type: "object",
            properties: {
              table_name: {
                type: "string",
                description: "Name of the table to describe",
              },
              server: {
                type: "string",
                description: "Server name (optional, defaults to 'default')",
              },
            },
            required: ["table_name"],
          },
        },
        {
          name: "query",
          description: "Execute a SELECT query (readonly operations only)",
          inputSchema: {
            type: "object",
            properties: {
              sql: {
                type: "string",
                description: "SQL SELECT query to execute",
              },
              server: {
                type: "string",
                description: "Server name (optional, defaults to 'default')",
              },
            },
            required: ["sql"],
          },
        },
        {
          name: "show_databases",
          description: "List all databases available",
          inputSchema: {
            type: "object",
            properties: {
              server: {
                type: "string",
                description: "Server name (optional, defaults to 'default')",
              },
            },
            required: [],
          },
        },
        {
          name: "use_database",
          description: "Switch to a different database on a server",
          inputSchema: {
            type: "object",
            properties: {
              database: {
                type: "string",
                description: "Database name to switch to",
              },
              server: {
                type: "string",
                description: "Server name (optional, defaults to 'default')",
              },
            },
            required: ["database"],
          },
        },
      ],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case "list_servers":
            return await this.listServers();

          case "list_tables":
            return await this.listTables(args.server);

          case "describe_table":
            if (!args.table_name) {
              throw new McpError(ErrorCode.InvalidParams, "table_name is required");
            }
            return await this.describeTable(args.table_name, args.server);

          case "query":
            if (!args.sql) {
              throw new McpError(ErrorCode.InvalidParams, "sql is required");
            }
            return await this.executeQuery(args.sql, args.server);

          case "show_databases":
            return await this.showDatabases(args.server);
            
          case "use_database":
            if (!args.database) {
              throw new McpError(ErrorCode.InvalidParams, "database is required");
            }
            return await this.useDatabase(args.database, args.server);

          default:
            throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
        }
      } catch (error) {
        if (error instanceof McpError) {
          throw error;
        }
        throw new McpError(ErrorCode.InternalError, `Database error: ${error.message}`);
      }
    });
  }

  async listServers() {
    const serverList = Array.from(this.servers.entries()).map(([name, config]) => {
      const connected = this.connections.has(name);
      return `- ${name}: ${config.user}@${config.host}:${config.port}/${config.database || '(no database)'} [${connected ? 'connected' : 'not connected'}]`;
    });
    
    if (serverList.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: "I don't see any MySQL servers configured. To set up servers, you'll need to configure the MYSQL_SERVERS environment variable with a JSON object, or set individual MYSQL_HOST, MYSQL_USER, and related variables.",
          },
        ],
      };
    }
    
    const serverCount = serverList.length;
    const connectedCount = Array.from(this.connections.keys()).length;
    
    return {
      content: [
        {
          type: "text",
          text: `I found ${serverCount} MySQL server${serverCount > 1 ? 's' : ''} configured, with ${connectedCount} currently connected:\n\n${serverList.join('\n')}\n\nYou can query any of these servers by adding the server parameter to your requests.`,
        },
      ],
    };
  }

  async listTables(serverName = 'default') {
    const connection = await this.connect(serverName);
    const [rows] = await connection.execute("SHOW TABLES");
    const tables = rows.map(row => Object.values(row)[0]);
    
    if (tables.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: `The database on server '${serverName}' appears to be empty - I couldn't find any tables. You might want to check if you're connected to the right database or if tables need to be created.`,
          },
        ],
      };
    }
    
    const dbConfig = this.servers.get(serverName);
    return {
      content: [
        {
          type: "text",
          text: `I found ${tables.length} table${tables.length > 1 ? 's' : ''} in the '${dbConfig.database}' database on server '${serverName}':\n\n${tables.map(table => `• ${table}`).join('\n')}\n\nYou can describe any of these tables or run SELECT queries on them.`,
        },
      ],
    };
  }

  async describeTable(tableName, serverName = 'default') {
    // Validate table name to prevent injection
    if (!/^[a-zA-Z0-9_]+$/.test(tableName)) {
      throw new McpError(ErrorCode.InvalidParams, "Invalid table name");
    }

    const connection = await this.connect(serverName);
    const [rows] = await connection.execute(`DESCRIBE \`${tableName}\``);
    
    const tableInfo = rows.map(row => ({
      field: row.Field,
      type: row.Type,
      null: row.Null,
      key: row.Key,
      default: row.Default,
      extra: row.Extra
    }));

    const output = `Table: ${tableName} (server: ${serverName})\n` +
      'Field | Type | Null | Key | Default | Extra\n' +
      '------|------|------|-----|---------|------\n' +
      tableInfo.map(col => 
        `${col.field} | ${col.type} | ${col.null} | ${col.key} | ${col.default || 'NULL'} | ${col.extra}`
      ).join('\n');

    return {
      content: [
        {
          type: "text",
          text: output,
        },
      ],
    };
  }

  async executeQuery(sql, serverName = 'default') {
    // Only allow SELECT queries for safety
    const trimmedSql = sql.trim().toLowerCase();
    if (!trimmedSql.startsWith('select') && !trimmedSql.startsWith('show') && !trimmedSql.startsWith('describe')) {
      throw new McpError(ErrorCode.InvalidParams, "For safety reasons, I can only execute SELECT, SHOW, and DESCRIBE queries. If you need to modify data, you'll need to use a different tool or connect directly to the database.");
    }

    const connection = await this.connect(serverName);
    const [rows] = await connection.execute(sql);
    
    if (rows.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: `I executed your query on server '${serverName}' successfully, but it didn't return any rows. This could mean the table is empty or your WHERE conditions didn't match any records.`,
          },
        ],
      };
    }

    // Format results as a table
    const columns = Object.keys(rows[0]);
    const header = columns.join(' | ');
    const separator = columns.map(() => '---').join(' | ');
    const dataRows = rows.map(row => 
      columns.map(col => String(row[col] || 'NULL')).join(' | ')
    ).join('\n');

    const dbConfig = this.servers.get(serverName);
    const result = `I found ${rows.length} row${rows.length > 1 ? 's' : ''} from your query on '${dbConfig.database}' database (server: ${serverName}):\n\n${header}\n${separator}\n${dataRows}`;

    return {
      content: [
        {
          type: "text",
          text: result,
        },
      ],
    };
  }

  async showDatabases(serverName = 'default') {
    const connection = await this.connect(serverName);
    const [rows] = await connection.execute("SHOW DATABASES");
    const databases = rows.map(row => Object.values(row)[0]);
    
    const dbConfig = this.servers.get(serverName);
    const currentDb = dbConfig.database;
    
    return {
      content: [
        {
          type: "text",
          text: `I can see ${databases.length} database${databases.length > 1 ? 's' : ''} on server '${serverName}':\n\n${databases.map(db => `• ${db}${db === currentDb ? ' (currently selected)' : ''}`).join('\n')}\n\nYou can switch to any of these databases using the use_database command.`,
        },
      ],
    };
  }

  async useDatabase(database, serverName = 'default') {
    const connection = await this.connect(serverName);
    
    // Validate database name
    if (!/^[a-zA-Z0-9_]+$/.test(database)) {
      throw new McpError(ErrorCode.InvalidParams, `The database name '${database}' contains invalid characters. Database names should only contain letters, numbers, and underscores.`);
    }
    
    try {
      await connection.execute(`USE \`${database}\``);
      
      // Update the stored configuration
      if (this.servers.has(serverName)) {
        this.servers.get(serverName).database = database;
      }
      
      // Get table count in the new database
      const [tables] = await connection.execute("SHOW TABLES");
      const tableCount = tables.length;
      
      return {
        content: [
          {
            type: "text",
            text: `Successfully switched to database '${database}' on server '${serverName}'. This database contains ${tableCount} table${tableCount !== 1 ? 's' : ''}. You can now run queries on this database.`,
          },
        ],
      };
    } catch (error) {
      throw new McpError(ErrorCode.InternalError, `I couldn't switch to database '${database}'. The database might not exist or you might not have permission to access it. Error: ${error.message}`);
    }
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("MySQL MCP server running on stdio");
    console.error(`Configured servers: ${Array.from(this.servers.keys()).join(', ') || 'none'}`);
  }
}

const server = new MySQLMCPServer();
server.run().catch(console.error);