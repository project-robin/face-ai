"""
Vercel Serverless Function - LangGraph Agent Analysis
Wraps the LangGraph facial analysis agent for Vercel deployment
"""
import json
import os
import sys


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


def handler(event, context):
    """
    Vercel serverless handler for Python (AWS Lambda-style signature)
    event: dict with method, headers, body, path, etc.
    context: Lambda context object (unused in Vercel)
    Returns dict with statusCode, headers, body
    """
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
        # Return error response
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'error': 'Agent module import failed',
                'details': str(import_error)
            })
        }
    
    # CORS headers + Agent identification
    headers = {
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,OPTIONS,POST',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Content-Type': 'application/json',
        'X-Powered-By': 'LangGraph-Agent',
        'X-Agent-Version': '1.0.0'
    }
    
    # Get HTTP method
    http_method = event.get('httpMethod') or event.get('method', 'GET')
    
    # Handle OPTIONS (CORS preflight)
    if http_method == 'OPTIONS':
        return {
            'statusCode': 200,
            'headers': headers,
            'body': ''
        }
    
    # Only allow POST
    if http_method != 'POST':
        return {
            'statusCode': 405,
            'headers': headers,
            'body': json.dumps({'error': 'Method not allowed'})
        }
    
    try:
        # Get headers (normalize to lowercase)
        event_headers = event.get('headers', {})
        event_headers_lower = {k.lower(): v for k, v in event_headers.items()}
        
        # Authenticate user
        auth_header = event_headers_lower.get('authorization')
        user, auth_error = verify_supabase_token(auth_header)
        
        if auth_error:
            status_code = 401 if auth_error in ['AUTH_REQUIRED', 'INVALID_TOKEN'] else 500
            return {
                'statusCode': status_code,
                'headers': headers,
                'body': json.dumps({
                    'error': 'Authentication failed',
                    'code': auth_error
                })
            }
        
        # Parse request body
        try:
            body_str = event.get('body', '{}')
            if isinstance(body_str, str):
                body = json.loads(body_str)
            else:
                body = body_str
        except Exception as e:
            print(f"JSON parse error: {e}")
            return {
                'statusCode': 400,
                'headers': headers,
                'body': json.dumps({
                    'error': 'Invalid JSON body',
                    'code': 'INVALID_JSON'
                })
            }
        
        # Extract parameters
        image_data = body.get('imageData')
        mime_type = body.get('mimeType', 'image/jpeg')
        
        if not image_data:
            return {
                'statusCode': 400,
                'headers': headers,
                'body': json.dumps({
                    'error': 'Missing imageData field',
                    'code': 'MISSING_IMAGE'
                })
            }
        
        # Validate image
        is_valid, validation_error = validate_image_data(image_data)
        if not is_valid:
            return {
                'statusCode': 400,
                'headers': headers,
                'body': json.dumps({
                    'error': validation_error,
                    'code': 'INVALID_IMAGE'
                })
            }
        
        # Run LangGraph agent
        thread_id = f"user_{user.id}"
        result = run_analysis(image_data, mime_type, thread_id)
        
        # Check for agent errors
        if 'error' in result:
            return {
                'statusCode': 500,
                'headers': headers,
                'body': json.dumps(result)
            }
        
        # Return successful result
        return {
            'statusCode': 200,
            'headers': headers,
            'body': json.dumps(result)
        }
        
    except Exception as e:
        print(f"Handler error: {e}")
        import traceback
        traceback.print_exc()
        
        return {
            'statusCode': 500,
            'headers': headers,
            'body': json.dumps({
                'error': 'Internal server error',
                'code': 'SERVER_ERROR',
                'details': str(e) if os.getenv('DEBUG') else None
            })
        }
