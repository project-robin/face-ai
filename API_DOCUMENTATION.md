# FACE-SCIENT API Documentation

## 1. Overview

Welcome to the FACE-SCIENT API! This API allows you to programmatically interact with the core features of the FACE-SCIENT platform, including managing user settings, sessions, AI-driven plans, and teams.

-   **API Purpose**: To provide developers with the tools to integrate their applications with FACE-SCIENT's backend services.
-   **Base URL**: `https://api.facescient.com/v1`
-   **Authentication**: The API uses Bearer tokens for authentication.
-   **Rate Limits**: The API is rate-limited to 1000 requests per minute per user.
-   **API Version**: `v1`

## 2. Authentication

All API requests must be authenticated using a Bearer token. You can obtain a token by having a user log in to your application via the FACE-SCIENT authentication flow.

The API key must be included in the `Authorization` header of your request.

**Example Authentication Header:**

```
Authorization: Bearer YOUR_JWT_TOKEN
```

### Security Considerations

-   Keep your API tokens secure and do not expose them in client-side code.
-   All API requests must be made over HTTPS.
-   Tokens have a limited lifetime and will need to be refreshed periodically.

## 3. Endpoints

### Settings API

Manages user-specific settings and configurations.

---

#### Get User Settings

**Method**: `GET`
**Path**: `/settings/`
**Description**: Retrieves the configuration settings for a specific user.

**Authentication Required**: Yes

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `user_id` | string | Yes | The ID of the user whose settings are to be fetched. |

**Response**:
-   Status Code: `200 OK`
    ```json
    {
      "status": true,
      "message": "success",
      "data": {
        "config": {
          "theme": "dark",
          "notifications": {
            "email": true,
            "sms": false
          }
        }
      }
    }
    ```

**Error Responses**:
-   `401 Unauthorized`: Missing/invalid token.
-   `404 Not Found`: User not found.
-   `500 Internal Server Error`: Server error.

**Example Request**:
```bash
curl -X GET "https://api.facescient.com/v1/settings/?user_id=USER_ID" \
     -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

#### Update User Settings

**Method**: `PUT`
**Path**: `/settings/`
**Description**: Updates the configuration settings for a specific user.

**Authentication Required**: Yes

**Request Body**:
```json
{
  "user_id": "USER_ID",
  "config": {
    "theme": "light",
    "notifications": {
      "email": true,
      "sms": true
    }
  }
}
```

**Response**:
-   Status Code: `200 OK`
    ```json
    {
      "status": true,
      "message": "Settings updated successfully"
    }
    ```

**Error Responses**:
-   `400 Bad Request`: Invalid input data.
-   `401 Unauthorized`: Missing/invalid token.
-   `404 Not Found`: User not found.
-   `500 Internal Server Error`: Server error.

**Example Request**:
```bash
curl -X PUT "https://api.facescient.com/v1/settings/" \
     -H "Authorization: Bearer YOUR_JWT_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "user_id": "USER_ID",
       "config": {
         "theme": "light"
       }
     }'
```

### Session API

Manages user sessions and their associated data.

---

#### List Sessions

**Method**: `GET`
**Path**: `/sessions/`
**Description**: Retrieves a list of all sessions for a specific user.

**Authentication Required**: Yes

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `user_id` | string | Yes | The ID of the user. |

**Response**:
-   Status Code: `200 OK`
    ```json
    {
        "status": true,
        "message": "success",
        "data": [
            {
                "id": 1,
                "user_id": "USER_ID",
                "created_at": "2025-11-17T10:00:00Z",
                "name": "My First Session"
            }
        ]
    }
    ```

---

#### Get a Single Session

**Method**: `GET`
**Path**: `/sessions/{sessionId}`
**Description**: Retrieves details for a specific session.

**Authentication Required**: Yes

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sessionId` | integer | Yes | The ID of the session. |

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `user_id` | string | Yes | The ID of the user. |

**Response**:
-   Status Code: `200 OK`
    ```json
    {
        "status": true,
        "message": "success",
        "data": {
            "id": 1,
            "user_id": "USER_ID",
            "created_at": "2025-11-17T10:00:00Z",
            "name": "My First Session"
        }
    }
    ```
---

#### Create a Session

**Method**: `POST`
**Path**: `/sessions/`
**Description**: Creates a new session for a user.

**Authentication Required**: Yes

**Request Body**:
```json
{
  "user_id": "USER_ID",
  "name": "New Analysis Session"
}
```

**Response**:
-   Status Code: `201 Created`
    ```json
    {
        "status": true,
        "message": "Session created successfully",
        "data": {
            "id": 2,
            "user_id": "USER_ID",
            "created_at": "2025-11-17T11:00:00Z",
            "name": "New Analysis Session"
        }
    }
    ```
---

#### Update a Session

**Method**: `PUT`
**Path**: `/sessions/{sessionId}`
**Description**: Updates the details of an existing session.

**Authentication Required**: Yes

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sessionId` | integer | Yes | The ID of the session to update. |

**Request Body**:
```json
{
  "user_id": "USER_ID",
  "name": "Updated Session Name"
}
```

**Response**:
-   Status Code: `200 OK`
    ```json
    {
        "status": true,
        "message": "Session updated successfully",
        "data": {
            "id": 1,
            "user_id": "USER_ID",
            "created_at": "2025-11-17T10:00:00Z",
            "name": "Updated Session Name"
        }
    }
    ```
---

#### Delete a Session

**Method**: `DELETE`
**Path**: `/sessions/{sessionId}`
**Description**: Deletes a specific session.

**Authentication Required**: Yes

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sessionId` | integer | Yes | The ID of the session to delete. |

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `user_id` | string | Yes | The ID of the user. |

**Response**:
-   Status Code: `200 OK`
    ```json
    {
        "status": true,
        "message": "Session deleted successfully"
    }
    ```

### Plan API

Manages AI-generated plans and tasks for users.

---

#### List Plans

**Method**: `GET`
**Path**: `/plans/`
**Description**: Retrieves all plans for a specific user.

**Authentication Required**: Yes

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `user_id` | string | Yes | The ID of the user. |

**Response**:
-   Status Code: `200 OK`
    ```json
    {
        "status": true,
        "message": "success",
        "data": [
            {
                "id": 1,
                "user_id": "USER_ID",
                "task": "Improve Skin Texture",
                "steps": [...] 
            }
        ]
    }
    ```
---

#### Get a Single Plan

**Method**: `GET`
**Path**: `/plans/{planId}`
**Description**: Retrieves a specific plan by its ID.

**Authentication Required**: Yes

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `planId` | integer | Yes | The ID of the plan. |

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `user_id` | string | Yes | The ID of the user. |

**Response**:
-   Status Code: `200 OK`
    ```json
    {
        "status": true,
        "message": "success",
        "data": {
            "id": 1,
            "user_id": "USER_ID",
            "task": "Improve Skin Texture",
            "steps": [
                {"step": 1, "action": "Use a gentle cleanser daily."},
                {"step": 2, "action": "Apply a vitamin C serum in the morning."}
            ]
        }
    }
    ```
---

#### Create a Plan

**Method**: `POST`
**Path**: `/plans/`
**Description**: Creates a new plan for a user.

**Authentication Required**: Yes

**Request Body**:
```json
{
  "user_id": "USER_ID",
  "task": "Enhance Jawline Definition",
  "steps": [
    {"step": 1, "action": "Perform daily facial exercises."},
    {"step": 2, "action": "Consider lymphatic drainage massage."}
  ]
}
```

**Response**:
-   Status Code: `201 Created`
    ```json
    {
        "status": true,
        "message": "Plan created successfully",
        "data": {
            "id": 2,
            "user_id": "USER_ID",
            "task": "Enhance Jawline Definition",
            "steps": [...] 
        }
    }
    ```
---

#### Learn a Plan from Session

**Method**: `POST`
**Path**: `/plans/learn_plan`
**Description**: Generates and learns a new plan based on a completed session.

**Authentication Required**: Yes

**Request Body**:
```json
{
  "session_id": 1,
  "user_id": "USER_ID"
}
```

**Response**:
-   Status Code: `200 OK`
    ```json
    {
        "status": true,
        "message": "Plan learned successfully",
        "data": {
            "id": 3,
            "user_id": "USER_ID",
            "task": "Learned Plan: Reduce Fine Lines",
            "steps": [...] 
        }
    }
    ```

### Team API

Manages teams and agent assignments.

---

#### List Teams

**Method**: `GET`
**Path**: `/teams/`
**Description**: Retrieves all teams associated with a user.

**Authentication Required**: Yes

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `user_id` | string | Yes | The ID of the user. |

**Response**:
-   Status Code: `200 OK`
    ```json
    {
        "status": true,
        "message": "success",
        "data": [
            {
                "id": 1,
                "name": "My Research Team",
                "user_id": "USER_ID"
            }
        ]
    }
    ```
---

#### Create a Team

**Method**: `POST`
**Path**: `/teams/`
**Description**: Creates a new team for a user.

**Authentication Required**: Yes

**Request Body**:
```json
{
  "name": "Aesthetic Analysis Group",
  "user_id": "USER_ID"
}
```

**Response**:
-   Status Code: `201 Created`
    ```json
    {
        "status": true,
        "message": "Team created successfully",
        "data": {
            "id": 2,
            "name": "Aesthetic Analysis Group",
            "user_id": "USER_ID"
        }
    }
    ```
---

#### Link Agent to Team

**Method**: `POST`
**Path**: `/teams/{teamId}/agents/{agentId}`
**Description**: Links an agent to a specific team.

**Authentication Required**: Yes

**Path Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `teamId` | integer | Yes | The ID of the team. |
| `agentId` | integer | Yes | The ID of the agent to link. |

**Response**:
-   Status Code: `200 OK`
    ```json
    {
        "status": true,
        "message": "Agent linked successfully"
    }
    ```

## 4. Data Models / Schemas

```typescript
interface Session {
  id: number;
  user_id: string;
  name: string;
  created_at: string; // ISO 8601 date string
}

interface Plan {
  id: number;
  user_id: string;
  task: string;
  steps: PlanStep[];
  created_at: string;
  updated_at: string;
}

interface PlanStep {
  step: number;
  action: string;
  is_completed: boolean;
}

interface Team {
  id: number;
  user_id: string;
  name: string;
}

interface AgentConfig {
  id: number;
  name: string;
  description: string;
}
```

## 5. Error Handling

The API uses a consistent error response format.

**Error Response Format**:
```json
{
  "status": false,
  "message": "A description of the error.",
  "code": 1 // Internal error code
}
```

**Common HTTP Status Codes**:
-   `400 Bad Request`: The request was malformed or contained invalid data.
-   `401 Unauthorized`: Authentication failed or was not provided.
-   `403 Forbidden`: The authenticated user does not have permission to perform the action.
-   `404 Not Found`: The requested resource does not exist.
-   `429 Too Many Requests`: The rate limit has been exceeded.
-   `500 Internal Server Error`: An unexpected error occurred on the server.

## 6. Code Examples

### JavaScript/TypeScript (using `fetch`)

```javascript
async function createTeam(userId, token) {
  const response = await fetch('https://api.facescient.com/v1/teams/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      name: 'New Team',
      user_id: userId
    })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Failed to create team');
  }

  const data = await response.json();
  return data.data;
}
```

### Python (using `requests`)

```python
import requests

def get_user_settings(user_id, token):
    headers = {
        'Authorization': f'Bearer {token}'
    }
    params = {
        'user_id': user_id
    }
    response = requests.get(
        'https://api.facescient.com/v1/settings/',
        headers=headers,
        params=params
    )
    response.raise_for_status()
    return response.json().get('data', {}).get('config', {})

```

## 7. Pagination

For endpoints that return a list of items (e.g., `GET /sessions/`), the API supports cursor-based pagination.

**Query Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `limit` | integer | No | The maximum number of items to return. Defaults to 20. |
| `cursor` | string | No | The cursor for the next page of results. |

**Response Metadata**:
```json
{
  "data": [...],
  "pagination": {
    "next_cursor": "CURSOR_STRING",
    "has_next_page": true
  }
}
```

## 9. Rate Limiting

The API enforces a rate limit to ensure fair usage.

-   **Limit**: 1000 requests per minute.
-   **Headers**: The following headers are returned with each response:
    -   `X-RateLimit-Limit`: The total number of requests allowed in the current window.
    -   `X-RateLimit-Remaining`: The number of requests remaining in the current window.
    -   `X-RateLimit-Reset`: The time when the rate limit window resets (in UTC epoch seconds).

If you exceed the rate limit, the API will return a `429 Too Many Requests` error.

## 12. Changelog

### Version 1.0.0 (Current) - November 17, 2025

-   **Initial Release**
-   Added endpoints for `Settings`, `Sessions`, `Plans`, and `Teams`.
-   Implemented Bearer token authentication.
