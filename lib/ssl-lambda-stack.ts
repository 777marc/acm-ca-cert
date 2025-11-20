import * as cdk from "aws-cdk-lib";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as iam from "aws-cdk-lib/aws-iam";
import * as logs from "aws-cdk-lib/aws-logs";
import { Construct } from "constructs";
import * as path from "path";

export interface SslLambdaStackProps extends cdk.StackProps {
  /**
   * Optional: ACM certificate ARN to use for SSL context
   */
  certificateArn?: string;
}

/**
 * Stack that creates a Lambda function demonstrating SSL/TLS API calls
 */
export class SslLambdaStack extends cdk.Stack {
  public readonly apiCallFunction: lambda.Function;

  constructor(scope: Construct, id: string, props?: SslLambdaStackProps) {
    super(scope, id, props);

    // Create Lambda function for making API calls with SSL context
    this.apiCallFunction = new lambda.Function(this, "ApiCallFunction", {
      runtime: lambda.Runtime.PYTHON_3_12,
      handler: "index.handler",
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      code: lambda.Code.fromInline(`
import json
import urllib.request
import urllib.error
import ssl
import os

def handler(event, context):
    """
    Lambda function that makes HTTPS API calls with custom SSL context.
    
    This demonstrates several approaches to SSL/TLS configuration:
    1. Default SSL context (most common)
    2. Custom SSL context with verification
    3. Using certificate from environment
    """
    
    # Get target URL from event or use default
    target_url = event.get('url', 'https://api.github.com/users/github')
    
    try:
        # Method 1: Using default SSL context (recommended for most cases)
        print(f"Making request to: {target_url}")
        
        # Create default SSL context with system CA certificates
        ssl_context = ssl.create_default_context()
        
        # Optional: Configure SSL context
        # ssl_context.check_hostname = True
        # ssl_context.verify_mode = ssl.CERT_REQUIRED
        
        # For custom CA certificates, you would load them like this:
        # ssl_context.load_verify_locations(cafile='/path/to/ca-bundle.crt')
        
        # If you have a client certificate from ACM (exported):
        # cert_arn = os.environ.get('CERTIFICATE_ARN')
        # if cert_arn:
        #     # In practice, you'd export the cert from ACM and load it
        #     # ssl_context.load_cert_chain(certfile, keyfile)
        #     pass
        
        # Make the HTTPS request
        request = urllib.request.Request(
            target_url,
            headers={
                'User-Agent': 'AWS Lambda Function',
                'Accept': 'application/json'
            }
        )
        
        with urllib.request.urlopen(request, context=ssl_context, timeout=10) as response:
            status_code = response.status
            response_data = response.read().decode('utf-8')
            
            # Parse JSON response if possible
            try:
                parsed_data = json.loads(response_data)
            except:
                parsed_data = response_data
            
            return {
                'statusCode': 200,
                'headers': {
                    'Content-Type': 'application/json'
                },
                'body': json.dumps({
                    'success': True,
                    'targetUrl': target_url,
                    'responseStatus': status_code,
                    'data': parsed_data,
                    'sslInfo': {
                        'protocol': ssl_context.protocol.name,
                        'verifyMode': str(ssl_context.verify_mode)
                    }
                }, indent=2)
            }
            
    except urllib.error.HTTPError as e:
        return {
            'statusCode': e.code,
            'body': json.dumps({
                'success': False,
                'error': f'HTTP Error: {e.code} - {e.reason}',
                'url': target_url
            })
        }
    except urllib.error.URLError as e:
        return {
            'statusCode': 500,
            'body': json.dumps({
                'success': False,
                'error': f'URL Error: {str(e.reason)}',
                'url': target_url
            })
        }
    except ssl.SSLError as e:
        return {
            'statusCode': 500,
            'body': json.dumps({
                'success': False,
                'error': f'SSL Error: {str(e)}',
                'url': target_url
            })
        }
    except Exception as e:
        return {
            'statusCode': 500,
            'body': json.dumps({
                'success': False,
                'error': f'Unexpected error: {str(e)}',
                'url': target_url
            })
        }
`),
      environment: {
        // Pass certificate ARN if provided
        ...(props?.certificateArn && { CERTIFICATE_ARN: props.certificateArn }),
      },
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    // Grant permissions to read from ACM if certificate is provided
    if (props?.certificateArn) {
      this.apiCallFunction.addToRolePolicy(
        new iam.PolicyStatement({
          actions: [
            "acm:DescribeCertificate",
            "acm:GetCertificate",
            "acm:ExportCertificate",
          ],
          resources: [props.certificateArn],
        })
      );
    }

    // Create a second Lambda for requests library (alternative approach)
    const requestsFunction = new lambda.Function(this, "RequestsFunction", {
      runtime: lambda.Runtime.PYTHON_3_12,
      handler: "index.handler",
      timeout: cdk.Duration.seconds(30),
      memorySize: 256,
      code: lambda.Code.fromInline(`
import json
import os

# Note: requests library is not included in Lambda by default
# You would need to package it as a layer or with your deployment
# This is a demonstration of how to use it

def handler(event, context):
    """
    Alternative implementation using requests library (if available).
    To use this, you need to include requests in a Lambda layer.
    """
    
    try:
        import requests
        
        target_url = event.get('url', 'https://api.github.com')
        
        # Configure SSL verification
        # verify=True uses system CA bundle
        # verify='/path/to/ca-bundle.crt' uses custom CA bundle
        # verify=False disables verification (not recommended for production)
        
        response = requests.get(
            target_url,
            verify=True,  # Verify SSL certificates
            timeout=10,
            headers={
                'User-Agent': 'AWS Lambda Function',
                'Accept': 'application/json'
            }
        )
        
        return {
            'statusCode': 200,
            'body': json.dumps({
                'success': True,
                'url': target_url,
                'statusCode': response.status_code,
                'data': response.json() if response.headers.get('content-type', '').startswith('application/json') else response.text
            }, indent=2)
        }
        
    except ImportError:
        return {
            'statusCode': 500,
            'body': json.dumps({
                'success': False,
                'error': 'requests library not available. Use urllib3 or package requests as a Lambda layer.'
            })
        }
    except Exception as e:
        return {
            'statusCode': 500,
            'body': json.dumps({
                'success': False,
                'error': str(e)
            })
        }
`),
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    // Outputs
    new cdk.CfnOutput(this, "ApiCallFunctionName", {
      value: this.apiCallFunction.functionName,
      description: "Lambda function for SSL API calls",
    });

    new cdk.CfnOutput(this, "ApiCallFunctionArn", {
      value: this.apiCallFunction.functionArn,
      description: "Lambda function ARN",
    });

    new cdk.CfnOutput(this, "RequestsFunctionName", {
      value: requestsFunction.functionName,
      description: "Alternative Lambda function (requires requests library)",
    });

    // Add invoke permissions for testing
    this.apiCallFunction.grantInvoke(
      new iam.ServicePrincipal("apigateway.amazonaws.com")
    );
  }
}
