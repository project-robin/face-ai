"""
Minimal test handler to verify Vercel Python runtime
"""
import json


def handler(event, context):
    """Minimal Vercel Python handler (AWS Lambda-style)"""
    http_method = event.get('httpMethod') or event.get('method', 'GET')
    path = event.get('path', 'unknown')
    
    return {
        'statusCode': 200,
        'headers': {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
        },
        'body': json.dumps({
            'success': True,
            'message': 'Python handler works!',
            'method': http_method,
            'path': path,
            'event_keys': list(event.keys())
        })
    }
