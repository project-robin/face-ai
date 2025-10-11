"""
Minimal test handler to verify Vercel Python runtime
"""
import json


def handler(request):
    """Minimal Vercel Python handler"""
    return {
        'statusCode': 200,
        'headers': {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
        },
        'body': json.dumps({
            'success': True,
            'message': 'Python handler works!',
            'method': request.method,
            'path': getattr(request, 'path', 'unknown')
        })
    }
