# Example: Testing the SSL Lambda Function

This document provides examples for testing the SSL Lambda function.

## Test Payloads

### Basic Test (Default GitHub API)

```json
{
  "url": "https://api.github.com/users/github"
}
```

### Custom API Test

```json
{
  "url": "https://jsonplaceholder.typicode.com/posts/1"
}
```

### Test with HTTPBin

```json
{
  "url": "https://httpbin.org/get"
}
```

## Using AWS CLI

```bash
# Set the function name
FUNCTION_NAME="SslLambdaStack-ApiCallFunctionXXXXXXXX"

# Test with default URL
aws lambda invoke \
  --function-name $FUNCTION_NAME \
  --payload '{}' \
  response.json && cat response.json | jq .

# Test with custom URL
aws lambda invoke \
  --function-name $FUNCTION_NAME \
  --payload '{"url": "https://jsonplaceholder.typicode.com/posts/1"}' \
  response.json && cat response.json | jq .
```

## Using AWS Console

1. Go to AWS Lambda Console
2. Select the function (e.g., `SslLambdaStack-ApiCallFunctionXXXXXXXX`)
3. Click "Test" tab
4. Create a new test event with the payload above
5. Click "Test" button
6. View the execution results

## Expected Response

```json
{
  "statusCode": 200,
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "success": true,
    "targetUrl": "https://api.github.com/users/github",
    "responseStatus": 200,
    "data": {
      "login": "github",
      "id": 9919,
      "...": "..."
    },
    "sslInfo": {
      "protocol": "PROTOCOL_TLS",
      "verifyMode": "VerifyMode.CERT_REQUIRED"
    }
  }
}
```

## PowerShell Testing

```powershell
# Get function name from CloudFormation outputs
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
