# ACM Certificate CDK Application

This AWS CDK application demonstrates how to:

1. Generate an ACM (AWS Certificate Manager) certificate with DNS validation
2. Use the certificate with API Gateway custom domain
3. Create Lambda functions that make SSL/TLS API calls

## Architecture

The application creates three stacks:

### 1. CertificateStack

- Creates an ACM certificate for your domain
- Uses DNS validation via Route53
- Supports subject alternative names (SANs)

### 2. ApiGatewayStack

- Creates a REST API with Lambda integration
- Configures custom domain using the ACM certificate
- Sets up Route53 A record for the custom domain
- Enables CORS and API logging

### 3. SslLambdaStack

- Lambda functions demonstrating HTTPS API calls with SSL context
- Shows how to configure SSL/TLS verification
- Includes examples for both `urllib` and `requests` libraries

## Prerequisites

1. **AWS Account** with appropriate permissions
2. **AWS CLI** configured with credentials
3. **Node.js** (v18 or later) and npm
4. **AWS CDK CLI**: Install with `npm install -g aws-cdk`
5. **Route53 Hosted Zone** for your domain
6. **Domain Name** that you own or control

## Configuration

Before deploying, update the configuration in `bin/app.ts` or set environment variables:

```bash
# Using environment variables (recommended)
export CDK_DEFAULT_ACCOUNT="123456789012"
export CDK_DEFAULT_REGION="us-east-1"
export DOMAIN_NAME="api.example.com"
export HOSTED_ZONE_NAME="example.com"
export SUBJECT_ALT_NAMES="*.example.com,www.example.com"
```

Or edit `bin/app.ts` directly:

```typescript
const config = {
  env: {
    account: "YOUR-ACCOUNT-ID",
    region: "us-east-1",
  },
  domainName: "api.example.com",
  hostedZoneName: "example.com",
  subjectAlternativeNames: ["*.example.com"],
};
```

## Installation

```bash
# Install dependencies
npm install

# Bootstrap CDK (first time only)
cdk bootstrap aws://ACCOUNT-ID/REGION
```

## Deployment

```bash
# Compile TypeScript
npm run build

# View changes before deployment
npm run diff

# Deploy all stacks
npm run deploy

# Or deploy individual stacks
cdk deploy CertificateStack
cdk deploy ApiGatewayStack
cdk deploy SslLambdaStack
```

### Deployment Notes

- **Certificate validation** may take 5-30 minutes as AWS validates DNS records
- The **API Gateway** stack will wait for the certificate to be issued
- Make sure your **Route53 hosted zone** is properly configured

## Usage

### Testing the API Gateway

After deployment, you'll get output with URLs:

```bash
# Test with the API Gateway URL
curl https://abcd1234.execute-api.us-east-1.amazonaws.com/prod/

# Test with custom domain (after DNS propagation)
curl https://api.example.com/
curl https://api.example.com/hello
curl https://api.example.com/status
```

### Testing the Lambda Functions

Test the SSL Lambda function:

```bash
# Get the function name from outputs
FUNCTION_NAME=$(aws cloudformation describe-stacks \
  --stack-name SslLambdaStack \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiCallFunctionName`].OutputValue' \
  --output text)

# Invoke the function
aws lambda invoke \
  --function-name $FUNCTION_NAME \
  --payload '{"url": "https://api.github.com/users/github"}' \
  response.json

# View the response
cat response.json
```

## Project Structure

```
acm-ca-cert/
├── bin/
│   └── app.ts                 # Main CDK app entry point
├── lib/
│   ├── certificate-stack.ts   # ACM certificate creation
│   ├── api-gateway-stack.ts   # API Gateway with custom domain
│   └── ssl-lambda-stack.ts    # Lambda for SSL API calls
├── cdk.json                   # CDK configuration
├── tsconfig.json              # TypeScript configuration
├── package.json               # Node.js dependencies
└── README.md                  # This file
```

## How It Works

### Certificate Creation

```typescript
// The certificate is created with DNS validation
const certificate = new acm.Certificate(this, "Certificate", {
  domainName: "api.example.com",
  validation: acm.CertificateValidation.fromDns(hostedZone),
});
```

### Using Certificate in API Gateway

```typescript
// Custom domain uses the certificate
const customDomain = new apigateway.DomainName(this, "CustomDomain", {
  domainName: "api.example.com",
  certificate: certificate,
  endpointType: apigateway.EndpointType.REGIONAL,
  securityPolicy: apigateway.SecurityPolicy.TLS_1_2,
});
```

### SSL Context in Lambda

```python
import ssl
import urllib.request

# Create SSL context with certificate verification
ssl_context = ssl.create_default_context()

# Make HTTPS request
request = urllib.request.Request(url)
response = urllib.request.urlopen(request, context=ssl_context)
```

## Cost Considerations

- **ACM Certificates**: Free for public certificates
- **API Gateway**: Pay per request (~$3.50 per million requests)
- **Lambda**: Free tier includes 1M requests/month
- **Route53**: $0.50/month per hosted zone + $0.40 per million queries
- **CloudWatch Logs**: Pay for log storage

## Cleanup

To avoid ongoing charges, destroy the stacks when done:

```bash
# Destroy all stacks
npm run destroy

# Or destroy individual stacks
cdk destroy SslLambdaStack
cdk destroy ApiGatewayStack
cdk destroy CertificateStack
```

**Note**: You may need to manually delete the certificate if it's still in use.

## Troubleshooting

### Certificate validation pending

- Ensure Route53 hosted zone is configured correctly
- Check NS records point to Route53 name servers
- Wait up to 30 minutes for validation

### Custom domain not accessible

- Wait for DNS propagation (can take up to 48 hours)
- Check Route53 A record is created correctly
- Verify API Gateway deployment completed

### Lambda SSL errors

- Ensure Lambda has internet access (via NAT or public subnet)
- Check security group allows outbound HTTPS (port 443)
- Verify the target API endpoint is accessible

## Security Best Practices

1. **Enable TLS 1.2+** for API Gateway (included in this example)
2. **Verify SSL certificates** in Lambda (enabled by default)
3. **Use IAM roles** for Lambda permissions (not access keys)
4. **Enable CloudWatch Logs** for debugging
5. **Implement API throttling** for production use
6. **Use AWS WAF** for additional API protection

## Additional Resources

- [AWS Certificate Manager Documentation](https://docs.aws.amazon.com/acm/)
- [API Gateway Custom Domains](https://docs.aws.amazon.com/apigateway/latest/developerguide/how-to-custom-domains.html)
- [AWS CDK Documentation](https://docs.aws.amazon.com/cdk/)
- [Python SSL Context](https://docs.python.org/3/library/ssl.html)

## License

MIT License - Feel free to use and modify for your projects.
