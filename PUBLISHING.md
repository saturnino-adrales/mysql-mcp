# Publishing to npm

This guide will walk you through publishing the MySQL MCP server to npm.

## Prerequisites

1. **npm account**: Create one at https://www.npmjs.com/signup
2. **Node.js**: Version 18 or higher installed
3. **Git repository** (optional but recommended)

## Step 1: Prepare Your Package

### 1.1 Update package.json

Edit `package.json` and replace the placeholder values:

```json
{
  "name": "@your-username/mysql-mcp",  // Change to your npm username
  "author": "Your Name <your.email@example.com>",  // Your actual name and email
  "repository": {
    "url": "https://github.com/your-username/mysql-mcp.git"  // Your GitHub repo
  }
}
```

**Note about naming:**
- Use `@your-username/mysql-mcp` for a scoped package (recommended)
- Or use a unique name like `mysql-mcp-server` if the name is available

### 1.2 Choose Your Package Name

Check if your desired name is available:
```bash
npm view mysql-mcp  # Check if name is taken
npm view @your-username/mysql-mcp  # Check scoped name
```

## Step 2: Login to npm

```bash
npm login
```

Enter your npm username, password, and email when prompted.

## Step 3: Test Your Package Locally

### 3.1 Test the package locally first:
```bash
# In the mysql-mcp directory
npm link

# In another directory, test installing it
cd /tmp
npm link @your-username/mysql-mcp

# Or test with npm pack
npm pack  # Creates a .tgz file
npm install /path/to/your-username-mysql-mcp-1.0.0.tgz
```

### 3.2 Verify the binary works:
```bash
mysql-mcp  # Should start the server
```

## Step 4: Publish to npm

### 4.1 First-time publish:
```bash
npm publish
```

For scoped packages, you need to set public access:
```bash
npm publish --access=public
```

### 4.2 Version Updates:

When making updates, bump the version first:
```bash
# For bug fixes (1.0.0 -> 1.0.1)
npm version patch

# For new features (1.0.0 -> 1.1.0)
npm version minor

# For breaking changes (1.0.0 -> 2.0.0)
npm version major

# Then publish
npm publish
```

## Step 5: Verify Publication

1. **Check npm website**: 
   Visit `https://www.npmjs.com/package/@your-username/mysql-mcp`

2. **Test installation**:
   ```bash
   npm install -g @your-username/mysql-mcp
   ```

## Step 6: Update Documentation

After publishing, update your README.md with npm installation instructions:

```markdown
## Installation

### From npm
```bash
npm install -g @your-username/mysql-mcp
```

### Claude Desktop Configuration

After installing from npm, configure Claude Desktop:

```json
{
  "mcpServers": {
    "mysql": {
      "command": "mysql-mcp",
      "env": {
        "MYSQL_HOST": "localhost",
        "MYSQL_USER": "root",
        "MYSQL_PASSWORD": "password",
        "MYSQL_DATABASE": "mydb"
      }
    }
  }
}
```
```

## Publishing Checklist

Before publishing, ensure:

- [ ] Package name is unique or scoped
- [ ] Version number is correct (start with 1.0.0)
- [ ] Author information is filled in
- [ ] Description clearly explains the package
- [ ] Keywords help with discoverability
- [ ] README.md has clear installation instructions
- [ ] LICENSE file exists (MIT recommended)
- [ ] .npmignore excludes unnecessary files
- [ ] Binary file has shebang (`#!/usr/bin/env node`)
- [ ] Package works when installed globally
- [ ] Environment variables are documented

## Common Issues

### 1. Permission Denied
If you get permission errors:
```bash
npm publish --access=public  # For scoped packages
```

### 2. Name Already Taken
- Use a scoped package: `@your-username/mysql-mcp`
- Or choose a different name: `mysql-mcp-server`, `claude-mysql-mcp`, etc.

### 3. Authentication Failed
```bash
npm logout
npm login  # Login again
```

### 4. Package Too Large
Check what's being included:
```bash
npm pack --dry-run
```
Update `.npmignore` to exclude large files.

## Maintenance

### Updating Your Package

1. Make your changes
2. Update version: `npm version patch/minor/major`
3. Publish: `npm publish`
4. Tag releases in Git:
   ```bash
   git tag v1.0.1
   git push origin v1.0.1
   ```

### Deprecating Versions
If you need to deprecate a version:
```bash
npm deprecate @your-username/mysql-mcp@1.0.0 "Critical bug, please update to 1.0.1"
```

### Unpublishing (within 72 hours)
```bash
npm unpublish @your-username/mysql-mcp@1.0.0
```

## Best Practices

1. **Semantic Versioning**: Follow semver.org guidelines
2. **Changelog**: Maintain a CHANGELOG.md file
3. **Testing**: Test package installation before publishing
4. **Documentation**: Keep README up-to-date with each release
5. **Security**: Never include credentials or .env files
6. **Tags**: Use npm tags for different release channels:
   ```bash
   npm publish --tag beta  # For beta releases
   npm publish --tag latest  # For stable releases (default)
   ```

## Example Complete Flow

```bash
# 1. Clone and prepare
git clone your-repo mysql-mcp
cd mysql-mcp
npm install

# 2. Update package.json with your info
# Edit: name, author, repository URLs

# 3. Login to npm
npm login

# 4. Test locally
npm link
cd /tmp && npm link @your-username/mysql-mcp

# 5. Publish
npm publish --access=public

# 6. Verify
npm view @your-username/mysql-mcp

# 7. Test installation
npm install -g @your-username/mysql-mcp
mysql-mcp  # Test the command
```

## After Publishing

1. **Share your package**: Post on social media, forums, or Claude community
2. **Monitor issues**: Watch for GitHub issues and npm feedback
3. **Update regularly**: Fix bugs and add features based on user feedback
4. **Document usage**: Create examples and tutorials

Your MySQL MCP server is now available for the entire Claude community to use!