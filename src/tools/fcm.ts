/**
 * Firebase Cloud Messaging (FCM) Tools
 *
 * MCP tools for sending push notifications.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { FirebaseClient } from '../client.js';
import type { FCMMessage } from '../types/entities.js';
import { formatError } from '../utils/formatters.js';

/**
 * Register all FCM tools
 */
export function registerFcmTools(server: McpServer, client: FirebaseClient): void {
  // ===========================================================================
  // Send to Token
  // ===========================================================================
  server.tool(
    'firebase_fcm_send_to_token',
    `Send a push notification to a specific device token.

Args:
  - token: Device registration token
  - title: Notification title
  - body: Notification body
  - data: Optional custom data payload (string key-value pairs)

Returns:
  Message ID of the sent notification.`,
    {
      token: z.string().describe('Device registration token'),
      title: z.string().describe('Notification title'),
      body: z.string().describe('Notification body'),
      data: z.record(z.string(), z.string()).optional().describe('Custom data payload'),
    },
    async ({ token, title, body, data }) => {
      try {
        const result = await client.fcmSendToToken(token, { title, body }, data);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: 'Notification sent to device',
                messageId: result.name,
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
  // Send to Topic
  // ===========================================================================
  server.tool(
    'firebase_fcm_send_to_topic',
    `Send a push notification to all devices subscribed to a topic.

Args:
  - topic: Topic name (without /topics/ prefix)
  - title: Notification title
  - body: Notification body
  - data: Optional custom data payload (string key-value pairs)

Returns:
  Message ID of the sent notification.`,
    {
      topic: z.string().describe('Topic name'),
      title: z.string().describe('Notification title'),
      body: z.string().describe('Notification body'),
      data: z.record(z.string(), z.string()).optional().describe('Custom data payload'),
    },
    async ({ topic, title, body, data }) => {
      try {
        const result = await client.fcmSendToTopic(topic, { title, body }, data);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Notification sent to topic: ${topic}`,
                messageId: result.name,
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
  // Send Advanced Message
  // ===========================================================================
  server.tool(
    'firebase_fcm_send',
    `Send an advanced FCM message with full configuration options.

Args:
  - message: Full FCM message object including:
    - token: Target device token (use this OR topic OR condition)
    - topic: Target topic name
    - condition: Topic condition expression (e.g., "'TopicA' in topics && 'TopicB' in topics")
    - notification: { title, body, image? }
    - data: Custom string data payload
    - android: Android-specific options
    - apns: iOS-specific options
    - webpush: Web push options

Returns:
  Message ID of the sent notification.`,
    {
      message: z.object({
        token: z.string().optional(),
        topic: z.string().optional(),
        condition: z.string().optional(),
        notification: z.object({
          title: z.string().optional(),
          body: z.string().optional(),
          image: z.string().optional(),
        }).optional(),
        data: z.record(z.string(), z.string()).optional(),
        android: z.object({
          collapseKey: z.string().optional(),
          priority: z.enum(['normal', 'high']).optional(),
          ttl: z.string().optional(),
          notification: z.object({
            title: z.string().optional(),
            body: z.string().optional(),
            icon: z.string().optional(),
            color: z.string().optional(),
            sound: z.string().optional(),
            channelId: z.string().optional(),
          }).optional(),
        }).optional(),
        apns: z.object({
          headers: z.record(z.string(), z.string()).optional(),
          payload: z.record(z.string(), z.unknown()).optional(),
        }).optional(),
        webpush: z.object({
          headers: z.record(z.string(), z.string()).optional(),
          data: z.record(z.string(), z.string()).optional(),
          notification: z.object({
            title: z.string().optional(),
            body: z.string().optional(),
            icon: z.string().optional(),
          }).optional(),
        }).optional(),
      }).describe('Full FCM message object'),
    },
    async ({ message }) => {
      try {
        const result = await client.fcmSend(message as FCMMessage);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: 'FCM message sent',
                messageId: result.name,
              }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
