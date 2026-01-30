# Firebase MCP Server

[![Primrose MCP](https://img.shields.io/badge/Primrose-MCP-blue)](https://primrose.dev/mcp/firebase)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A Model Context Protocol (MCP) server for Firebase, enabling AI assistants to interact with Firestore, Authentication, Realtime Database, Storage, FCM, and Remote Config.

## Features

- **Firestore** - Document database operations (CRUD, queries, collections)
- **Authentication** - User management and authentication
- **Realtime Database** - Real-time data synchronization
- **Storage** - Cloud storage file operations
- **FCM** - Firebase Cloud Messaging for push notifications
- **Remote Config** - Remote configuration management

## Quick Start

The recommended way to use this MCP server is through the Primrose SDK:

```bash
npm install primrose-mcp
```

```typescript
import { PrimroseMCP } from 'primrose-mcp';

const primrose = new PrimroseMCP({
  service: 'firebase',
  headers: {
    'X-Firebase-Access-Token': 'your-oauth-access-token',
    'X-Firebase-Project-ID': 'your-project-id'
  }
});
```

## Manual Installation

If you prefer to run the MCP server directly:

```bash
# Clone the repository
git clone https://github.com/primrose-ai/primrose-mcp-firebase.git
cd primrose-mcp-firebase

# Install dependencies
npm install

# Run locally
npm run dev
```

## Configuration

### Required Headers

| Header | Description |
|--------|-------------|
| `X-Firebase-Access-Token` | OAuth2 access token (from service account) |
| `X-Firebase-Project-ID` | Firebase project ID |

### Optional Headers

| Header | Description |
|--------|-------------|
| `X-Firebase-Database-URL` | Realtime Database URL (for RTDB operations) |

## Available Tools

### Firestore Tools
- Document CRUD operations
- Collection queries with filters
- Batch operations
- Transaction support

### Authentication Tools
- User management (create, update, delete)
- User lookup by email/phone
- Custom claims management

### Realtime Database Tools
- Read and write data
- Query data with filters
- Real-time data sync operations

### Storage Tools
- File upload and download
- File deletion
- Bucket management

### FCM Tools
- Send push notifications
- Topic messaging
- Device group messaging

### Remote Config Tools
- Get and update remote config
- Publish configurations
- Version management

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Type checking
npm run typecheck

# Linting
npm run lint
```

## Related Resources

- [Primrose SDK Documentation](https://primrose.dev/docs)
- [Firebase Documentation](https://firebase.google.com/docs)
- [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup)
- [Model Context Protocol](https://modelcontextprotocol.io)

## License

MIT
