from fastapi import WebSocket
from typing import Dict, List, Optional
import json
import asyncio
from datetime import datetime

class ConnectionManager:
    def __init__(self):
        # Map project_id to list of active WebSockets with user info
        self.active_connections: Dict[int, List[Dict]] = {}
        # Map user_id to their active connections
        self.user_connections: Dict[int, List[Dict]] = {}

    async def connect(self, websocket: WebSocket, project_id: int, user_id: Optional[int] = None):
        await websocket.accept()
        connection_info = {
            "websocket": websocket,
            "user_id": user_id,
            "connected_at": datetime.utcnow()
        }
        
        if project_id not in self.active_connections:
            self.active_connections[project_id] = []
        self.active_connections[project_id].append(connection_info)
        
        # Track user connections
        if user_id:
            if user_id not in self.user_connections:
                self.user_connections[user_id] = []
            self.user_connections[user_id].append(connection_info)
        
        # Notify others about new connection
        await self.broadcast_to_project(project_id, {
            "type": "user_connected",
            "user_id": user_id,
            "timestamp": datetime.utcnow().isoformat()
        }, exclude_user=user_id)

    def disconnect(self, websocket: WebSocket, project_id: int, user_id: Optional[int] = None):
        # Remove from project connections
        if project_id in self.active_connections:
            self.active_connections[project_id] = [
                conn for conn in self.active_connections[project_id] 
                if conn["websocket"] != websocket
            ]
            if not self.active_connections[project_id]:
                del self.active_connections[project_id]
        
        # Remove from user connections
        if user_id and user_id in self.user_connections:
            self.user_connections[user_id] = [
                conn for conn in self.user_connections[user_id] 
                if conn["websocket"] != websocket
            ]
            if not self.user_connections[user_id]:
                del self.user_connections[user_id]
        
        # Notify others about disconnection
        asyncio.create_task(self.broadcast_to_project(project_id, {
            "type": "user_disconnected",
            "user_id": user_id,
            "timestamp": datetime.utcnow().isoformat()
        }, exclude_user=user_id))

    async def broadcast_to_project(self, project_id: int, message: dict, exclude_user: Optional[int] = None):
        """Broadcast message to all users in a project, optionally excluding a specific user"""
        if project_id in self.active_connections:
            disconnected = []
            for connection_info in self.active_connections[project_id]:
                if exclude_user and connection_info.get("user_id") == exclude_user:
                    continue
                
                try:
                    await connection_info["websocket"].send_json(message)
                except Exception:
                    disconnected.append(connection_info)
            
            # Clean up disconnected connections
            for conn in disconnected:
                self.disconnect(conn["websocket"], project_id, conn.get("user_id"))

    async def send_to_user(self, user_id: int, message: dict):
        """Send message to all connections of a specific user"""
        if user_id in self.user_connections:
            disconnected = []
            for connection_info in self.user_connections[user_id]:
                try:
                    await connection_info["websocket"].send_json(message)
                except Exception:
                    disconnected.append(connection_info)
            
            # Clean up disconnected connections
            for conn in disconnected:
                # Find which project this connection was for
                for project_id, connections in self.active_connections.items():
                    if conn in connections:
                        self.disconnect(conn["websocket"], project_id, user_id)
                        break

    async def broadcast_task_update(self, project_id: int, task_data: dict, event_type: str = "task_updated"):
        """Broadcast task-related updates"""
        await self.broadcast_to_project(project_id, {
            "type": event_type,
            "data": task_data,
            "timestamp": datetime.utcnow().isoformat()
        })

    async def broadcast_sprint_update(self, project_id: int, sprint_data: dict, event_type: str = "sprint_updated"):
        """Broadcast sprint-related updates"""
        await self.broadcast_to_project(project_id, {
            "type": event_type,
            "data": sprint_data,
            "timestamp": datetime.utcnow().isoformat()
        })

    async def broadcast_discussion_update(self, project_id: int, discussion_data: dict, event_type: str = "discussion_updated"):
        """Broadcast discussion-related updates"""
        await self.broadcast_to_project(project_id, {
            "type": event_type,
            "data": discussion_data,
            "timestamp": datetime.utcnow().isoformat()
        })

    def get_project_users(self, project_id: int) -> List[int]:
        """Get list of active user IDs in a project"""
        if project_id not in self.active_connections:
            return []
        
        user_ids = set()
        for connection_info in self.active_connections[project_id]:
            if connection_info.get("user_id"):
                user_ids.add(connection_info["user_id"])
        
        return list(user_ids)

    def get_user_projects(self, user_id: int) -> List[int]:
        """Get list of project IDs where a user is connected"""
        if user_id not in self.user_connections:
            return []
        
        project_ids = set()
        for connection_info in self.user_connections[user_id]:
            # Find which project this connection belongs to
            for project_id, connections in self.active_connections.items():
                if connection_info in connections:
                    project_ids.add(project_id)
                    break
        
        return list(project_ids)

manager = ConnectionManager()
