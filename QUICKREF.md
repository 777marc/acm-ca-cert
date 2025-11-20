# Quick Reference - Common Commands

## Project Setup

```powershell
# Install dependencies
npm install

# Compile TypeScript
npm run build

# Watch mode (auto-compile on changes)
npm run watch
```

## CDK Commands

```powershell
# List all stacks
cdk list

# Synthesize CloudFormation templates
npm run synth
# or
cdk synth

# Show differences between deployed and local
npm run diff
# or
cdk diff

# Deploy all stacks
npm run deploy
# or
cdk deploy --all

# Deploy specific stack
cdk deploy CertificateStack
cdk deploy ApiGatewayStack
cdk deploy SslLambdaStack

# Destroy all resources
npm run destroy
# or
cdk destroy --all

# View CloudFormation template for a stack
cdk synth CertificateStack
```

## Environment Variables

```powershell
# Test without domain (Lambda only)
$env:SKIP_DOMAIN_STACKS='true'
cdk deploy SslLambdaStack

# With domain configuration
$env:CDK_DEFAULT_ACCOUNT='123456789012'
$env:CDK_DEFAULT_REGION='us-east-1'
$env:DOMAIN_NAME='api.example.com'
$env:HOSTED_ZONE_NAME='example.com'
cdk deploy --all
```

## Testing Commands

### Test API Gateway

```powershell
# Get API URL from CloudFormation
$ApiUrl = aws cloudformation describe-stacks `
  --stack-name ApiGatewayStack `
  --query 'Stacks[0].Outputs[?OutputKey==`ApiUrl`].OutputValue' `
  --output text

# Test endpoints
Invoke-RestMethod -Uri "$ApiUrl"
Invoke-RestMethod -Uri "$ApiUrl/hello"
Invoke-RestMethod -Uri "$ApiUrl/status"

# Test with custom domain
Invoke-RestMethod -Uri "https://api.example.com/"
```

### Test Lambda Function

```powershell
# Get function name
$FunctionName = aws cloudformation describe-stacks `
  --stack-name SslLambdaStack `
  --query 'Stacks[0].Outputs[?OutputKey==`ApiCallFunctionName`].OutputValue' `
  --output text

# Invoke with default URL
aws lambda invoke `
  --function-name $FunctionName `
  --payload '{}' `
  response.json

# Invoke with custom URL
aws lambda invoke `
  --function-name $FunctionName `
  --payload '{\"url\": \"https://httpbin.org/get\"}' `
  response.json

# View response
Get-Content response.json | ConvertFrom-Json | ConvertTo-Json -Depth 10
```

## AWS CLI Commands

### Check Certificate Status

```powershell
# List certificates
aws acm list-certificates

# Get certificate details
$CertArn = aws cloudformation describe-stacks `
  --stack-name CertificateStack `
  --query 'Stacks[0].Outputs[?OutputKey==`CertificateArn`].OutputValue' `
  --output text

aws acm describe-certificate --certificate-arn $CertArn
```

### Check API Gateway

```powershell
# List APIs
aws apigateway get-rest-apis

# Get API details
$ApiId = aws cloudformation describe-stacks `
  --stack-name ApiGatewayStack `
  --query 'Stacks[0].Outputs[?OutputKey==`ApiId`].OutputValue' `
  --output text

aws apigateway get-rest-api --rest-api-id $ApiId
```

### Check Lambda Functions

```powershell
# List functions
aws lambda list-functions

# Get function details
aws lambda get-function --function-name $FunctionName

# View logs
aws logs tail /aws/lambda/$FunctionName --follow
```

### Check Route53

```powershell
# List hosted zones
aws route53 list-hosted-zones

# List records in hosted zone
$HostedZoneId = aws route53 list-hosted-zones `
  --query 'HostedZones[?Name==`example.com.`].Id' `
  --output text

aws route53 list-resource-record-sets --hosted-zone-id $HostedZoneId
```

## Monitoring & Logs

```powershell
# View Lambda logs
aws logs tail /aws/lambda/$FunctionName --follow

# View API Gateway logs
$LogGroupName = "/aws/apigateway/ApiGatewayStack-Api"
aws logs tail $LogGroupName --follow

# View CloudFormation events
aws cloudformation describe-stack-events --stack-name CertificateStack

# Get stack outputs
aws cloudformation describe-stacks `
  --stack-name ApiGatewayStack `
  --query 'Stacks[0].Outputs'
```

## Troubleshooting

```powershell
# Check AWS credentials
aws sts get-caller-identity

# Check CDK version
cdk --version

# Check Node.js version
node --version

# View CDK context
cat cdk.context.json

# Clear CDK context cache
Remove-Item cdk.context.json
cdk context --clear

# Bootstrap CDK (if needed)
cdk bootstrap

# View CloudFormation stack status
aws cloudformation describe-stacks --stack-name CertificateStack

# Check for stack errors
aws cloudformation describe-stack-events `
  --stack-name CertificateStack `
  --query 'StackEvents[?ResourceStatus==`CREATE_FAILED`]'
```

## DNS Checks

```powershell
# Check DNS resolution
nslookup api.example.com

# Check with specific DNS server
nslookup api.example.com 8.8.8.8

# Test HTTPS connection
curl -v https://api.example.com
```

## Useful Aliases

Add to your PowerShell profile (`$PROFILE`):

```powershell
function cdk-deploy-all { cdk deploy --all --require-approval never }
function cdk-destroy-all { cdk destroy --all --force }
function cdk-build { npm run build }
function cdk-test-lambda {
    param([string]$url = "https://api.github.com/users/github")
    $FunctionName = aws cloudformation describe-stacks `
        --stack-name SslLambdaStack `
        --query 'Stacks[0].Outputs[?OutputKey==`ApiCallFunctionName`].OutputValue' `
        --output text
    aws lambda invoke --function-name $FunctionName --payload "{`"url`": `"$url`"}" response.json
    Get-Content response.json | ConvertFrom-Json | ConvertTo-Json -Depth 10
}
```

## Project Structure Quick Reference

```
acm-ca-cert/
├── bin/
│   └── app.ts                    # Main CDK app (entry point)
├── lib/
│   ├── certificate-stack.ts      # ACM certificate creation
│   ├── api-gateway-stack.ts      # API Gateway + custom domain
│   └── ssl-lambda-stack.ts       # Lambda for SSL API calls
├── cdk.json                      # CDK configuration
├── package.json                  # Node.js dependencies
├── README.md                     # Main documentation
├── DEPLOYMENT.md                 # Deployment guide
├── TESTING.md                    # Testing examples
└── QUICKREF.md                   # This file
```

## Important Notes

- Always run `npm run build` after making code changes
- Use `cdk diff` before deploying to preview changes
- Certificate validation can take 5-30 minutes
- DNS propagation can take up to 48 hours
- Lambda functions need internet access for API calls
- Free tier includes 1M Lambda requests/month
