# Deployment Guide

This guide walks you through deploying the ACM Certificate CDK application.

## Quick Start (Lambda Only - No Domain Required)

If you want to test the Lambda functions without setting up a domain:

```powershell
# Set environment variable to skip domain stacks
$env:SKIP_DOMAIN_STACKS='true'

# Bootstrap CDK (first time only)
cdk bootstrap

# Deploy
cdk deploy SslLambdaStack
```

## Full Deployment (With Custom Domain)

### Step 1: Prerequisites

1. **AWS Account Setup**

   - AWS CLI configured with credentials
   - Appropriate IAM permissions for CloudFormation, Lambda, API Gateway, ACM, Route53

2. **Domain Requirements**

   - A domain name registered (e.g., via Route53 or external registrar)
   - Route53 hosted zone configured for your domain
   - Domain name servers pointing to Route53 (if using external registrar)

3. **Install AWS CDK CLI**
   ```powershell
   npm install -g aws-cdk
   ```

### Step 2: Configure Your Domain

Update environment variables:

```powershell
# Set your AWS account and region
$env:CDK_DEFAULT_ACCOUNT='123456789012'  # Your AWS account ID
$env:CDK_DEFAULT_REGION='us-east-1'      # Your preferred region

# Set your domain configuration
$env:DOMAIN_NAME='api.example.com'       # Your API domain
$env:HOSTED_ZONE_NAME='example.com'      # Your Route53 hosted zone

# Optional: Subject Alternative Names
$env:SUBJECT_ALT_NAMES='*.example.com,www.example.com'
```

Or create a `.env` file (copy from `.env.example`):

```
CDK_DEFAULT_ACCOUNT=123456789012
CDK_DEFAULT_REGION=us-east-1
DOMAIN_NAME=api.example.com
HOSTED_ZONE_NAME=example.com
```

### Step 3: Bootstrap CDK (First Time Only)

```powershell
# Bootstrap your AWS environment
cdk bootstrap aws://$env:CDK_DEFAULT_ACCOUNT/$env:CDK_DEFAULT_REGION
```

### Step 4: Preview Changes

```powershell
# Compile TypeScript
npm run build

# View what will be created
cdk diff
```

### Step 5: Deploy

#### Option A: Deploy All Stacks

```powershell
cdk deploy --all
```

#### Option B: Deploy Stacks Individually

```powershell
# 1. Deploy certificate first
cdk deploy CertificateStack

# Wait for certificate validation (5-30 minutes)
# You can check status in ACM console

# 2. Deploy API Gateway
cdk deploy ApiGatewayStack

# 3. Deploy Lambda functions
cdk deploy SslLambdaStack
```

### Step 6: Verify Deployment

After deployment completes, you'll see outputs like:

```
CertificateStack.CertificateArn = arn:aws:acm:us-east-1:123456789012:certificate/...
ApiGatewayStack.ApiUrl = https://abc123.execute-api.us-east-1.amazonaws.com/prod/
ApiGatewayStack.CustomDomainUrl = https://api.example.com
SslLambdaStack.ApiCallFunctionName = SslLambdaStack-ApiCallFunctionXXXXXXXX
```

### Step 7: Test Your Deployment

#### Test API Gateway

```powershell
# Test with default API Gateway URL
Invoke-RestMethod -Uri "https://abc123.execute-api.us-east-1.amazonaws.com/prod/"

# Test with custom domain (after DNS propagation)
Invoke-RestMethod -Uri "https://api.example.com/"
Invoke-RestMethod -Uri "https://api.example.com/hello"
Invoke-RestMethod -Uri "https://api.example.com/status"
```

#### Test Lambda Function

```powershell
# Get function name
$FunctionName = aws cloudformation describe-stacks `
  --stack-name SslLambdaStack `
  --query 'Stacks[0].Outputs[?OutputKey==`ApiCallFunctionName`].OutputValue' `
  --output text

# Invoke function
aws lambda invoke `
  --function-name $FunctionName `
  --payload '{\"url\": \"https://api.github.com/users/github\"}' `
  response.json

# View response
Get-Content response.json | ConvertFrom-Json | ConvertTo-Json -Depth 10
```

## Deployment Timeline

- **Certificate Stack**: 5-30 minutes (DNS validation time)
- **API Gateway Stack**: 2-5 minutes
- **Lambda Stack**: 1-2 minutes
- **DNS Propagation**: Up to 48 hours (usually within minutes)

## Common Issues and Solutions

### Issue: Certificate validation stuck

**Solution:**

1. Verify Route53 hosted zone exists: `aws route53 list-hosted-zones`
2. Check domain name servers point to Route53
3. Look for validation CNAME records in Route53
4. Wait up to 30 minutes for validation

### Issue: Custom domain returns 403/404

**Solution:**

1. Wait for DNS propagation (up to 48 hours)
2. Check Route53 A record exists for custom domain
3. Verify API Gateway base path mapping is correct
4. Try using `nslookup api.example.com` to check DNS

### Issue: Lambda cannot make HTTPS requests

**Solution:**

1. Ensure Lambda has internet access (NAT Gateway or public subnet)
2. Check VPC security groups allow outbound HTTPS (port 443)
3. Verify IAM role has necessary permissions
4. Check CloudWatch Logs for specific error messages

### Issue: CDK bootstrap fails

**Solution:**

```powershell
# Ensure you have the correct AWS credentials
aws sts get-caller-identity

# Bootstrap with explicit account/region
cdk bootstrap aws://123456789012/us-east-1 --profile your-profile
```

## Updating the Stack

```powershell
# Make changes to code
# Rebuild
npm run build

# Preview changes
cdk diff

# Deploy updates
cdk deploy --all
```

## Cost Management

Monitor costs in AWS Cost Explorer. Typical costs:

- ACM Certificate: **FREE** for public certificates
- API Gateway: ~$3.50 per million requests
- Lambda: First 1M requests/month FREE
- Route53: $0.50/month per hosted zone
- CloudWatch Logs: Minimal (few cents)

## Cleanup

To remove all resources and stop incurring charges:

```powershell
# Destroy all stacks
cdk destroy --all

# Confirm each deletion when prompted
```

**Important Notes:**

- CloudWatch Logs may be retained (can be deleted manually)
- Route53 hosted zone is not deleted (must be deleted manually if desired)
- S3 buckets created by CDK bootstrap remain (for future deployments)

## Security Checklist

Before production deployment:

- [ ] Enable AWS WAF for API Gateway protection
- [ ] Configure API throttling limits
- [ ] Set up CloudWatch alarms for errors
- [ ] Enable AWS X-Ray tracing
- [ ] Review and tighten IAM policies
- [ ] Enable VPC endpoints if Lambda uses VPC
- [ ] Configure custom domain with proper SSL/TLS settings
- [ ] Set up CloudTrail logging
- [ ] Configure backup and disaster recovery

## Next Steps

1. **Add Authentication**: Implement AWS Cognito or API Keys
2. **Add Monitoring**: Set up CloudWatch dashboards and alarms
3. **Add CI/CD**: Use AWS CodePipeline or GitHub Actions
4. **Add Tests**: Implement unit and integration tests
5. **Add WAF Rules**: Protect against common attacks

## Support

For issues with:

- **AWS CDK**: https://github.com/aws/aws-cdk/issues
- **This Project**: Check README.md and TESTING.md

## References

- [AWS CDK Workshop](https://cdkworkshop.com/)
- [ACM User Guide](https://docs.aws.amazon.com/acm/latest/userguide/)
- [API Gateway Developer Guide](https://docs.aws.amazon.com/apigateway/latest/developerguide/)
