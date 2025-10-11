"""
Vercel Serverless Function - LangGraph Agent Analysis
Wraps the LangGraph facial analysis agent for Vercel deployment
"""
import json
import os
import sys
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs


def verify_supabase_token(auth_header):
    """Verify Supabase JWT token"""
    if not auth_header or not auth_header.startswith('Bearer '):
        return None, 'AUTH_REQUIRED'
    
    token = auth_header[7:]
    
    try:
        from supabase import create_client
        
        supabase_url = os.getenv('SUPABASE_URL')
        supabase_key = os.getenv('SUPABASE_SERVICE_KEY')
        
        if not supabase_url or not supabase_key:
            return None, 'CONFIG_ERROR'
        
        supabase = create_client(supabase_url, supabase_key)
        user = supabase.auth.get_user(token)
        
        if not user or not user.user:
            return None, 'INVALID_TOKEN'
        
        return user.user, None
        
    except Exception as e:
        print(f"Auth error: {e}")
        return None, 'AUTH_ERROR'


def validate_image_data(image_data):
    """Validate base64 image data"""
    if not image_data or not isinstance(image_data, str):
        return False, "Invalid image data"
    
    # Check base64 format
    import re
    if not re.match(r'^[A-Za-z0-9+/]+=*$', image_data):
        return False, "Invalid base64 encoding"
    
    # Check size (max 10MB)
    try:
        size_bytes = (len(image_data) * 3) / 4
        max_size = 10 * 1024 * 1024
        
        if size_bytes > max_size:
            return False, "Image too large (max 10MB)"
    except:
        return False, "Invalid image data"
    
    return True, None


class handler(BaseHTTPRequestHandler):
    """
    Vercel Python serverless handler using BaseHTTPRequestHandler
    This is the required pattern for Vercel Python functions
    """
    
    def _send_json_response(self, status_code, data):
        """Helper to send JSON responses"""
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Credentials', 'true')
        self.send_header('Access-Control-Allow-Methods', 'GET,OPTIONS,POST')
        self.send_header('Access-Control-Allow-Headers', 'Authorization, Content-Type')
        self.send_header('X-Powered-By', 'LangGraph-Agent')
        self.send_header('X-Agent-Version', '1.0.0')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode('utf-8'))
    
    def do_OPTIONS(self):
        """Handle CORS preflight"""
        self._send_json_response(200, {})
        return
    
    def do_GET(self):
        """GET not allowed - return method info"""
        self._send_json_response(405, {
            'error': 'Method not allowed',
            'allowed_methods': ['POST'],
            'endpoint': 'LangGraph Facial Analysis Agent'
        })
        return
    
    def do_POST(self):
        """Handle POST requests for facial analysis"""
        try:
            # Import agent module inside handler to avoid module-level execution
            try:
                # Add agent directory to path
                agent_path = os.path.join(os.path.dirname(__file__), '..')
                if agent_path not in sys.path:
                    sys.path.insert(0, agent_path)
                
                from agent.facial_analysis_agent import run_analysis
            except Exception as import_error:
                print(f"Import error: {import_error}")
                import traceback
                traceback.print_exc()
                self._send_json_response(500, {
                    'error': 'Agent module import failed',
                    'details': str(import_error)
                })
                return
            
            # Authenticate user
            auth_header = self.headers.get('Authorization')
            user, auth_error = verify_supabase_token(auth_header)
            
            if auth_error:
                status_code = 401 if auth_error in ['AUTH_REQUIRED', 'INVALID_TOKEN'] else 500
                self._send_json_response(status_code, {
                    'error': 'Authentication failed',
                    'code': auth_error
                })
                return
            
            # Parse request body
            try:
                content_length = int(self.headers.get('Content-Length', 0))
                if content_length == 0:
                    self._send_json_response(400, {
                        'error': 'Empty request body',
                        'code': 'EMPTY_BODY'
                    })
                    return
                
                body_bytes = self.rfile.read(content_length)
                body = json.loads(body_bytes.decode('utf-8'))
            except json.JSONDecodeError as e:
                print(f"JSON parse error: {e}")
                self._send_json_response(400, {
                    'error': 'Invalid JSON body',
                    'code': 'INVALID_JSON',
                    'details': str(e)
                })
                return
            except Exception as e:
                print(f"Body parse error: {e}")
                self._send_json_response(400, {
                    'error': 'Request parsing error',
                    'code': 'PARSE_ERROR'
                })
                return
            
            # Extract parameters
            image_data = body.get('imageData')
            mime_type = body.get('mimeType', 'image/jpeg')
            
            if not image_data:
                self._send_json_response(400, {
                    'error': 'Missing imageData field',
                    'code': 'MISSING_IMAGE'
                })
                return
            
            # Validate image
            is_valid, validation_error = validate_image_data(image_data)
            if not is_valid:
                self._send_json_response(400, {
                    'error': validation_error,
                    'code': 'INVALID_IMAGE'
                })
                return
            
            # Run LangGraph agent
            thread_id = f"user_{user.id}"
            result = run_analysis(image_data, mime_type, thread_id)
            
            # Check for agent errors
            if 'error' in result:
                self._send_json_response(500, result)
                return
            
            # Return successful result
            self._send_json_response(200, result)
            return
            
        except Exception as e:
            print(f"Handler error: {e}")
            import traceback
            traceback.print_exc()
            
            self._send_json_response(500, {
                'error': 'Internal server error',
                'code': 'SERVER_ERROR',
                'details': str(e) if os.getenv('DEBUG') else None
            })
            return
