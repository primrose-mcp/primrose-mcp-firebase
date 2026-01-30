/**
 * Firebase Auth Tools
 *
 * MCP tools for Firebase Authentication user management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { FirebaseClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all Firebase Auth tools
 */
export function registerAuthTools(server: McpServer, client: FirebaseClient): void {
  // ===========================================================================
  // List Users
  // ===========================================================================
  server.tool(
    'firebase_auth_list_users',
    `List Firebase Auth users.

Args:
  - maxResults: Maximum users to return (1-1000, default: 100)
  - pageToken: Pagination token from previous response
  - format: Response format ('json' or 'markdown')

Returns:
  List of users with their profile information.`,
    {
      maxResults: z.number().int().min(1).max(1000).default(100).describe('Maximum users to return'),
      pageToken: z.string().optional().describe('Pagination token'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ maxResults, pageToken, format }) => {
      try {
        const result = await client.authListUsers({ maxResults, pageToken });
        return formatResponse({ items: result.users, nextPageToken: result.nextPageToken }, format, 'users');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get User by UID
  // ===========================================================================
  server.tool(
    'firebase_auth_get_user',
    `Get a Firebase Auth user by UID.

Args:
  - uid: The user's unique ID
  - format: Response format

Returns:
  The user's profile information.`,
    {
      uid: z.string().describe('User UID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ uid, format }) => {
      try {
        const user = await client.authGetUser(uid);
        return formatResponse(user, format, 'user');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get User by Email
  // ===========================================================================
  server.tool(
    'firebase_auth_get_user_by_email',
    `Get a Firebase Auth user by email address.

Args:
  - email: The user's email address
  - format: Response format

Returns:
  The user's profile information.`,
    {
      email: z.string().email().describe('User email'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ email, format }) => {
      try {
        const user = await client.authGetUserByEmail(email);
        return formatResponse(user, format, 'user');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get User by Phone Number
  // ===========================================================================
  server.tool(
    'firebase_auth_get_user_by_phone',
    `Get a Firebase Auth user by phone number.

Args:
  - phoneNumber: The user's phone number (E.164 format, e.g., +1234567890)
  - format: Response format

Returns:
  The user's profile information.`,
    {
      phoneNumber: z.string().describe('Phone number in E.164 format'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ phoneNumber, format }) => {
      try {
        const user = await client.authGetUserByPhoneNumber(phoneNumber);
        return formatResponse(user, format, 'user');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Create User
  // ===========================================================================
  server.tool(
    'firebase_auth_create_user',
    `Create a new Firebase Auth user.

Args:
  - email: User's email address
  - password: User's password (min 6 characters)
  - displayName: User's display name
  - phoneNumber: User's phone number (E.164 format)
  - photoUrl: URL to user's profile photo
  - emailVerified: Whether email is verified (default: false)
  - disabled: Whether account is disabled (default: false)

Returns:
  The created user.`,
    {
      email: z.string().email().optional().describe('User email'),
      password: z.string().min(6).optional().describe('User password'),
      displayName: z.string().optional().describe('Display name'),
      phoneNumber: z.string().optional().describe('Phone number (E.164)'),
      photoUrl: z.string().url().optional().describe('Profile photo URL'),
      emailVerified: z.boolean().default(false).describe('Email verified status'),
      disabled: z.boolean().default(false).describe('Account disabled status'),
    },
    async (input) => {
      try {
        const user = await client.authCreateUser(input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'User created', user }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update User
  // ===========================================================================
  server.tool(
    'firebase_auth_update_user',
    `Update an existing Firebase Auth user.

Args:
  - uid: User's UID
  - email: New email address
  - password: New password
  - displayName: New display name
  - phoneNumber: New phone number
  - photoUrl: New profile photo URL
  - emailVerified: Email verified status
  - disabled: Account disabled status
  - customAttributes: Custom claims JSON string (max 1000 chars)

Returns:
  The updated user.`,
    {
      uid: z.string().describe('User UID'),
      email: z.string().email().optional(),
      password: z.string().min(6).optional(),
      displayName: z.string().optional(),
      phoneNumber: z.string().optional(),
      photoUrl: z.string().url().optional(),
      emailVerified: z.boolean().optional(),
      disabled: z.boolean().optional(),
      customAttributes: z.string().max(1000).optional().describe('Custom claims JSON'),
    },
    async ({ uid, ...input }) => {
      try {
        const user = await client.authUpdateUser(uid, input);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'User updated', user }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete User
  // ===========================================================================
  server.tool(
    'firebase_auth_delete_user',
    `Delete a Firebase Auth user.

Args:
  - uid: User's UID

Returns:
  Confirmation of deletion.`,
    {
      uid: z.string().describe('User UID to delete'),
    },
    async ({ uid }) => {
      try {
        await client.authDeleteUser(uid);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `User ${uid} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Batch Delete Users
  // ===========================================================================
  server.tool(
    'firebase_auth_delete_users',
    `Delete multiple Firebase Auth users at once.

Args:
  - uids: Array of user UIDs to delete (max 1000)

Returns:
  Success and failure counts.`,
    {
      uids: z.array(z.string()).min(1).max(1000).describe('User UIDs to delete'),
    },
    async ({ uids }) => {
      try {
        const result = await client.authDeleteUsers(uids);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Deleted ${result.successCount} users, ${result.failureCount} failures`,
                ...result,
              }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Send Email Verification
  // ===========================================================================
  server.tool(
    'firebase_auth_send_email_verification',
    `Send an email verification link to a user.

Args:
  - email: User's email address

Returns:
  Confirmation that the email was sent.`,
    {
      email: z.string().email().describe('User email'),
    },
    async ({ email }) => {
      try {
        await client.authSendEmailVerification(email);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Verification email sent to ${email}` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Send Password Reset
  // ===========================================================================
  server.tool(
    'firebase_auth_send_password_reset',
    `Send a password reset email to a user.

Args:
  - email: User's email address

Returns:
  Confirmation that the email was sent.`,
    {
      email: z.string().email().describe('User email'),
    },
    async ({ email }) => {
      try {
        await client.authSendPasswordReset(email);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Password reset email sent to ${email}` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Set Custom Claims
  // ===========================================================================
  server.tool(
    'firebase_auth_set_custom_claims',
    `Set custom claims on a Firebase Auth user (for role-based access control).

Args:
  - uid: User's UID
  - claims: Custom claims object (e.g., { admin: true, role: "editor" })

Returns:
  Confirmation that claims were set.`,
    {
      uid: z.string().describe('User UID'),
      claims: z.record(z.string(), z.unknown()).describe('Custom claims object'),
    },
    async ({ uid, claims }) => {
      try {
        await client.authSetCustomClaims(uid, claims);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Custom claims set for user ${uid}`, claims }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
