import json
from channels.generic.websocket import AsyncWebsocketConsumer


class ViolationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.group_name = "violations_live"
        user = self.scope.get('user')
        if not user or not user.is_authenticated:
            await self.close(code=4001)
            return
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()
        await self.send(text_data=json.dumps({
            'type': 'connection_established',
            'message': 'Connected to violations live stream',
        }))

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive(self, text_data):
        data = json.loads(text_data)
        if data.get('type') == 'ping':
            await self.send(text_data=json.dumps({'type': 'pong'}))

    async def violation_detected(self, event):
        await self.send(text_data=json.dumps({
            'type': 'violation',
            'camera_id': event.get('camera_id'),
            'camera_name': event.get('camera_name'),
            'ppe_type': event.get('ppe_type'),
            'zone': event.get('zone'),
            'confidence': event.get('confidence'),
            'snapshot_url': event.get('snapshot_url'),
            'timestamp': event.get('timestamp'),
            'violation_id': event.get('violation_id'),
        }))
