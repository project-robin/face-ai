"""
Minimal test handler to verify Vercel Python runtime
"""
import json
from http.server import BaseHTTPRequestHandler


class handler(BaseHTTPRequestHandler):
    """Minimal Vercel Python handler using BaseHTTPRequestHandler"""
    
    def do_GET(self):
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        
        response_data = {
            'success': True,
            'message': 'Python handler works!',
            'method': 'GET',
            'path': self.path
        }
        
        self.wfile.write(json.dumps(response_data).encode('utf-8'))
        return
    
    def do_POST(self):
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        
        response_data = {
            'success': True,
            'message': 'POST works too!',
            'method': 'POST'
        }
        
        self.wfile.write(json.dumps(response_data).encode('utf-8'))
        return
