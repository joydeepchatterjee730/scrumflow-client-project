# ScrumFlow API Documentation

## Overview

Complete REST API reference for the ScrumFlow Agile Project Management System backend.

**Base URL**: `http://localhost:8000/api` (development)

**Authentication**: JWT Bearer Token in Authorization header
```
Authorization: Bearer <your_jwt_token>
```

**Response Format**: JSON

**Content-Type**: `application/json`

---

## Authentication Endpoints

### Register New User

**Endpoint**: `POST /auth/register`

**Description**: Create a new user account

**Request Body**:
```json
{
  "full_name": "John Doe",
  "email": "john@example.com",
  "password": "secure_password_123"
}
```

**Response** (Status: 201):
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "full_name": "John Doe",
    "email": "john@example.com",
    "role": "developer",
    "is_active": true,
    "created_at": "2024-02-10T10:30:00Z",
    "updated_at": "2024-02-10T10:30:00Z"
  }
}
```

**Error Responses**:
- `400`: User with this email already exists
- `422`: Invalid email format or password too weak

---

### Login with Email & Password

**Endpoint**: `POST /auth/login`

**Description**: Authenticate with email and password

**Request Body**:
```json
{
  "email": "john@example.com",
  "password": "secure_password_123"
}
```

**Response** (Status: 200):
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "full_name": "John Doe",
    "email": "john@example.com",
    "role": "developer",
    "is_active": true
  }
}
```

**Error Responses**:
- `401`: Invalid email or password
- `403`: User account is inactive

---

### Google OAuth Login

**Endpoint**: `POST /auth/google`

**Description**: Authenticate with Google ID token

**Request Body**:
```json
{
  "token": "google_id_token_here"
}
```

**Response** (Status: 200):
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user": {
    "id": 2,
    "full_name": "Jane Smith",
    "email": "jane@gmail.com",
    "role": "developer",
    "is_active": true,
    "created_at": "2024-02-10T10:30:00Z"
  },
  "created": true
}
```

**Response Fields**:
- `created`: `true` if new user was created, `false` if existing user
- Other fields same as login response

**Error Responses**:
- `400`: Invalid Google token
- `401`: Token expired or invalid signature

---

### Refresh JWT Token

**Endpoint**: `POST /auth/refresh`

**Description**: Get a new access token using current token

**Headers**:
```
Authorization: Bearer <current_token>
```

**Response** (Status: 200):
```json
{
  "access_token": "new_token_here",
  "token_type": "bearer"
}
```

**Error Responses**:
- `401`: Token expired or invalid
- `403`: User not active

---

### Get Current User

**Endpoint**: `GET /auth/me`

**Description**: Get current authenticated user's information

**Headers**:
```
Authorization: Bearer <token>
```

**Response** (Status: 200):
```json
{
  "id": 1,
  "full_name": "John Doe",
  "email": "john@example.com",
  "role": "developer",
  "is_active": true,
  "created_at": "2024-02-10T10:30:00Z",
  "updated_at": "2024-02-10T10:30:00Z"
}
```

**Error Responses**:
- `401`: Unauthorized (missing or invalid token)

---

## User Endpoints

### Get Current User Profile

**Endpoint**: `GET /users/me`

**Response**:
```json
{
  "id": 1,
  "full_name": "John Doe",
  "email": "john@example.com",
  "role": "developer",
  "profile": {
    "user_id": 1,
    "bio": "Full-stack developer",
    "github_url": "https://github.com/johndoe",
    "portfolio_url": "https://johndoe.dev",
    "phone": "+1234567890",
    "country_code": "US",
    "availability": "Available for freelance work",
    "years_of_experience": 5,
    "hourly_rate": 50,
    "is_public": true
  }
}
```

---

### Update Current User

**Endpoint**: `PUT /users/me`

**Request Body**:
```json
{
  "full_name": "John Updated",
  "role": "scrum_master"
}
```

**Response**: Updated user object

---

### Get User by ID

**Endpoint**: `GET /users/{user_id}`

**Description**: Get any user's public information

**Response**:
```json
{
  "id": 2,
  "full_name": "Jane Smith",
  "email": "jane@example.com",
  "role": "product_owner",
  "profile": {
    "bio": "Product Manager",
    "years_of_experience": 3,
    "is_public": true
  }
}
```

---

### Get User Profile

**Endpoint**: `GET /users/me/profile`

**Response**:
```json
{
  "user_id": 1,
  "bio": "Full-stack developer",
  "github_url": "https://github.com/johndoe",
  "portfolio_url": "https://johndoe.dev",
  "profile_picture": "https://example.com/avatar.jpg",
  "phone": "+1234567890",
  "country_code": "US",
  "address": "San Francisco, CA",
  "availability": "Available",
  "years_of_experience": 5,
  "hourly_rate": 50,
  "is_public": true,
  "skills": [
    {
      "id": 1,
      "profile_id": 1,
      "name": "Python",
      "proficiency": "expert"
    },
    {
      "id": 2,
      "profile_id": 1,
      "name": "React",
      "proficiency": "advanced"
    }
  ]
}
```

---

### Update User Profile

**Endpoint**: `PUT /users/me/profile`

**Request Body**:
```json
{
  "bio": "Updated bio",
  "github_url": "https://github.com/johndoe",
  "portfolio_url": "https://johndoe.dev",
  "phone": "+1234567890",
  "country_code": "US",
  "availability": "Available for new projects",
  "years_of_experience": 6,
  "hourly_rate": 60,
  "is_public": true
}
```

---

### Add Skill

**Endpoint**: `POST /users/me/skills`

**Request Body**:
```json
{
  "name": "TypeScript",
  "proficiency": "advanced"
}
```

**Valid Proficiency Levels**: `beginner`, `intermediate`, `advanced`, `expert`

**Response**:
```json
{
  "id": 3,
  "profile_id": 1,
  "name": "TypeScript",
  "proficiency": "advanced"
}
```

---

### Delete Skill

**Endpoint**: `DELETE /users/me/skills/{skill_id}`

**Response**: Status 204 (No Content)

---

### Search Freelancers

**Endpoint**: `GET /users/search/freelancers`

**Query Parameters**:
- `name` (optional): Search by name
- `skill` (optional): Filter by skill
- `min_years` (optional): Minimum years of experience
- `max_hourly_rate` (optional): Maximum hourly rate
- `skip` (optional): Pagination offset (default: 0)
- `limit` (optional): Results per page (default: 10)

**Example**: `/users/search/freelancers?skill=Python&max_hourly_rate=100`

**Response**:
```json
[
  {
    "id": 3,
    "full_name": "Alex Developer",
    "email": "alex@example.com",
    "role": "freelancer",
    "profile": {
      "years_of_experience": 4,
      "hourly_rate": 75,
      "skills": ["Python", "JavaScript"],
      "is_public": true
    }
  }
]
```

---

## Project Endpoints

### Create Project

**Endpoint**: `POST /projects`

**Request Body**:
```json
{
  "name": "E-Commerce Platform",
  "description": "Build a modern e-commerce platform with React and FastAPI"
}
```

**Response** (Status: 201):
```json
{
  "id": 1,
  "name": "E-Commerce Platform",
  "description": "Build a modern e-commerce platform...",
  "created_by": 1,
  "created_at": "2024-02-10T10:30:00Z",
  "updated_at": "2024-02-10T10:30:00Z",
  "members": [
    {
      "id": 1,
      "full_name": "John Doe",
      "email": "john@example.com"
    }
  ]
}
```

---

### List Projects

**Endpoint**: `GET /projects`

**Query Parameters**:
- `skip` (optional): Pagination offset
- `limit` (optional): Results per page

**Response**:
```json
[
  {
    "id": 1,
    "name": "E-Commerce Platform",
    "description": "...",
    "created_by": 1,
    "created_at": "2024-02-10T10:30:00Z"
  }
]
```

---

### Get Project Details

**Endpoint**: `GET /projects/{project_id}`

**Response**:
```json
{
  "id": 1,
  "name": "E-Commerce Platform",
  "description": "...",
  "created_by": 1,
  "created_at": "2024-02-10T10:30:00Z",
  "members": [
    {
      "id": 1,
      "full_name": "John Doe",
      "role": "developer"
    },
    {
      "id": 2,
      "full_name": "Jane Smith",
      "role": "product_owner"
    }
  ],
  "sprints": [
    {
      "id": 1,
      "name": "Sprint 1",
      "status": "active"
    }
  ],
  "tasks_count": 25,
  "completed_tasks": 10
}
```

---

### Update Project

**Endpoint**: `PUT /projects/{project_id}`

**Requirements**: Must be project creator

**Request Body**:
```json
{
  "name": "Updated Project Name",
  "description": "Updated description"
}
```

---

### Delete Project

**Endpoint**: `DELETE /projects/{project_id}`

**Requirements**: Must be project creator

**Response**: Status 204

---

### Add Team Member

**Endpoint**: `POST /projects/{project_id}/members/{user_id}`

**Requirements**: Must be project creator

**Response**:
```json
{
  "success": true,
  "message": "User added to project"
}
```

---

### Remove Team Member

**Endpoint**: `DELETE /projects/{project_id}/members/{user_id}`

**Requirements**: Must be project creator

**Response**: Status 204

---

## Sprint Endpoints

### Create Sprint

**Endpoint**: `POST /sprints`

**Request Body**:
```json
{
  "project_id": 1,
  "name": "Sprint 1",
  "goal": "Implement user authentication",
  "start_date": "2024-02-12",
  "end_date": "2024-02-26"
}
```

**Response**:
```json
{
  "id": 1,
  "project_id": 1,
  "name": "Sprint 1",
  "goal": "Implement user authentication",
  "status": "planning",
  "start_date": "2024-02-12",
  "end_date": "2024-02-26",
  "created_at": "2024-02-10T10:30:00Z"
}
```

---

### Get Sprint

**Endpoint**: `GET /sprints/{sprint_id}`

**Response**:
```json
{
  "id": 1,
  "project_id": 1,
  "name": "Sprint 1",
  "goal": "Implement user authentication",
  "status": "planning",
  "start_date": "2024-02-12",
  "end_date": "2024-02-26",
  "tasks": [
    {
      "id": 1,
      "title": "User registration",
      "status": "todo",
      "priority": "high"
    }
  ],
  "progress": {
    "total": 5,
    "completed": 2,
    "in_progress": 1,
    "todo": 2
  }
}
```

---

### Update Sprint

**Endpoint**: `PUT /sprints/{sprint_id}`

**Request Body**:
```json
{
  "name": "Updated Sprint Name",
  "goal": "Updated goal",
  "status": "active",
  "start_date": "2024-02-12",
  "end_date": "2024-02-26"
}
```

**Valid Status Values**: `planning`, `active`, `completed`, `cancelled`

---

### Delete Sprint

**Endpoint**: `DELETE /sprints/{sprint_id}`

**Response**: Status 204

---

### List Project Sprints

**Endpoint**: `GET /sprints/project/{project_id}`

**Response**: Array of sprint objects

---

## Task Endpoints

### Create Task

**Endpoint**: `POST /tasks`

**Request Body**:
```json
{
  "project_id": 1,
  "sprint_id": 1,
  "title": "Implement login endpoint",
  "description": "Create /auth/login endpoint with JWT",
  "status": "todo",
  "priority": "high",
  "assignee_id": 2
}
```

**Valid Status Values**: `todo`, `in_progress`, `done`, `blocked`

**Valid Priority Values**: `low`, `medium`, `high`, `critical`

**Response**:
```json
{
  "id": 1,
  "project_id": 1,
  "sprint_id": 1,
  "title": "Implement login endpoint",
  "description": "...",
  "status": "todo",
  "priority": "high",
  "assignee_id": 2,
  "assignee": {
    "id": 2,
    "full_name": "Jane Smith"
  },
  "created_at": "2024-02-10T10:30:00Z"
}
```

---

### Get Task

**Endpoint**: `GET /tasks/{task_id}`

**Response**: Task object with full details

---

### Update Task

**Endpoint**: `PUT /tasks/{task_id}`

**Request Body** (all fields optional):
```json
{
  "title": "Updated title",
  "description": "Updated description",
  "status": "in_progress",
  "priority": "medium",
  "assignee_id": 3,
  "sprint_id": 2
}
```

---

### Delete Task

**Endpoint**: `DELETE /tasks/{task_id}`

**Requirements**: Must be project member or creator

**Response**: Status 204

---

### List Project Tasks

**Endpoint**: `GET /tasks/project/{project_id}`

**Response**: Array of tasks in project

---

### List Sprint Tasks

**Endpoint**: `GET /tasks/sprint/{sprint_id}`

**Response**: Array of tasks in sprint

---

## Discussion Endpoints

### Create Discussion

**Endpoint**: `POST /discussions`

**Request Body**:
```json
{
  "project_id": 1,
  "title": "Database Schema Design",
  "content": "We should discuss the optimal database structure..."
}
```

**Response**:
```json
{
  "id": 1,
  "project_id": 1,
  "title": "Database Schema Design",
  "content": "...",
  "author_id": 1,
  "author": {
    "id": 1,
    "full_name": "John Doe"
  },
  "created_at": "2024-02-10T10:30:00Z",
  "updated_at": "2024-02-10T10:30:00Z"
}
```

---

### Get Discussion

**Endpoint**: `GET /discussions/{discussion_id}`

**Response**: Discussion object with author info

---

### Update Discussion

**Endpoint**: `PUT /discussions/{discussion_id}`

**Requirements**: Must be discussion author

**Request Body**:
```json
{
  "title": "Updated title",
  "content": "Updated content"
}
```

---

### Delete Discussion

**Endpoint**: `DELETE /discussions/{discussion_id}`

**Requirements**: Must be discussion author or project creator

**Response**: Status 204

---

### List Project Discussions

**Endpoint**: `GET /discussions/project/{project_id}`

**Response**: Array of discussions sorted by newest first

---

## Marketplace Endpoints

### Create Service Request

**Endpoint**: `POST /marketplace/requests`

**Request Body**:
```json
{
  "title": "Need a React Developer",
  "description": "Looking for experienced React developer for 3-month project",
  "budget": 15000
}
```

**Response**:
```json
{
  "id": 1,
  "created_by": 1,
  "title": "Need a React Developer",
  "description": "...",
  "budget": 15000,
  "status": "open",
  "created_at": "2024-02-10T10:30:00Z",
  "creator": {
    "id": 1,
    "full_name": "John Doe"
  }
}
```

---

### List Open Service Requests

**Endpoint**: `GET /marketplace/requests`

**Query Parameters**:
- `skip`: Pagination offset
- `limit`: Results per page
- `order_by`: `newest`, `oldest`, `budget_high`

**Response**: Array of service requests

---

### Get Service Request

**Endpoint**: `GET /marketplace/requests/{request_id}`

**Response**:
```json
{
  "id": 1,
  "title": "Need a React Developer",
  "description": "...",
  "budget": 15000,
  "status": "open",
  "applications": [
    {
      "id": 1,
      "freelancer": {
        "id": 3,
        "full_name": "Alex Developer",
        "role": "freelancer"
      },
      "proposal": "I have 5 years of React experience...",
      "status": "pending"
    }
  ]
}
```

---

### Update Service Request

**Endpoint**: `PUT /marketplace/requests/{request_id}`

**Requirements**: Must be request creator

**Request Body**:
```json
{
  "title": "Updated title",
  "description": "Updated description",
  "budget": 20000
}
```

---

### Close Service Request

**Endpoint**: `POST /marketplace/requests/{request_id}/close`

**Requirements**: Must be request creator

**Request Body**:
```json
{
  "message": "Closed - position filled"
}
```

---

### Delete Service Request

**Endpoint**: `DELETE /marketplace/requests/{request_id}`

**Requirements**: Must be request creator, status must be `open`

---

### Apply for Service Request

**Endpoint**: `POST /marketplace/applications`

**Request Body**:
```json
{
  "service_request_id": 1,
  "proposal": "I'm very interested in this project. I have 5 years of React experience..."
}
```

**Response**:
```json
{
  "id": 1,
  "service_request_id": 1,
  "freelancer_id": 3,
  "proposal": "...",
  "status": "pending",
  "created_at": "2024-02-10T10:30:00Z"
}
```

---

### View Service Request Applications

**Endpoint**: `GET /marketplace/applications/{request_id}`

**Requirements**: Must be request creator

**Response**: Array of applications for the request

---

### Accept Application

**Endpoint**: `POST /marketplace/applications/{application_id}/accept`

**Requirements**: Must be request creator

**Response**:
```json
{
  "id": 1,
  "status": "accepted",
  "message": "Application accepted"
}
```

---

### Reject Application

**Endpoint**: `POST /marketplace/applications/{application_id}/reject`

**Requirements**: Must be request creator

**Response**:
```json
{
  "id": 1,
  "status": "rejected",
  "message": "Application rejected"
}
```

---

## Error Responses

All error responses follow this format:

```json
{
  "detail": "Error message here"
}
```

### Common Status Codes

| Status | Meaning |
|--------|---------|
| 200 | OK - Successful request |
| 201 | Created - Resource created successfully |
| 204 | No Content - Successful deletion |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Missing or invalid token |
| 403 | Forbidden - Don't have permission |
| 404 | Not Found - Resource doesn't exist |
| 409 | Conflict - Resource already exists |
| 422 | Unprocessable Entity - Validation error |
| 500 | Internal Server Error - Server error |

### Authentication Errors

```json
{
  "detail": "Not authenticated"
}
```

### Validation Errors

```json
{
  "detail": [
    {
      "loc": ["body", "email"],
      "msg": "invalid email format",
      "type": "value_error.email"
    }
  ]
}
```

---

## Rate Limiting

API endpoints are rate-limited to prevent abuse:

- **Auth endpoints**: 5 requests per minute per IP
- **API endpoints**: 100 requests per minute per user
- **Search endpoints**: 20 requests per minute per user

**Rate Limit Headers**:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1707571800
```

---

## Pagination

List endpoints support pagination:

**Query Parameters**:
- `skip`: Number of items to skip (default: 0)
- `limit`: Number of items to return (default: 10, max: 100)

**Example**:
```
GET /projects?skip=0&limit=10
```

**Response**:
```json
[
  { ... },
  { ... }
]
```

---

## Filtering & Sorting

Some endpoints support filtering and sorting:

**Query Parameters**:
- `status`: Filter by status
- `priority`: Filter by priority
- `assignee_id`: Filter by assignee
- `sort_by`: Sort by field
- `order`: `asc` or `desc`

**Example**:
```
GET /tasks?sprint_id=1&status=todo&sort_by=priority&order=desc
```

---

## Testing with cURL

**Create Project**:
```bash
curl -X POST http://localhost:8000/api/projects \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Project",
    "description": "Test project"
  }'
```

**Get Projects**:
```bash
curl -X GET http://localhost:8000/api/projects \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Login**:
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

---

## WebSocket Support (Future)

Real-time updates via WebSocket (coming soon):
```
ws://localhost:8000/ws/project/{project_id}
```

---

## Changelog

### v1.0.0 (Current)
- Initial release
- Authentication with JWT and Google OAuth
- Project, Sprint, Task management
- Team collaboration with discussions
- Freelance marketplace
- User profiles and skills

---

## Support

For API issues:
1. Check [Deployment Guide](./DEPLOYMENT_GUIDE.md)
2. Review logs: `journalctl -u scrumflow -f`
3. Test endpoint: `curl http://localhost:8000/docs`
4. Contact: support@scrumflow.dev

Last Updated: February 2024
