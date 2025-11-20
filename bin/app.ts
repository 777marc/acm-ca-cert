#!/usr/bin/env node
import "source-map-support/register";
import * as cdk from "aws-cdk-lib";
import { CertificateStack } from "../lib/certificate-stack";
import { ApiGatewayStack } from "../lib/api-gateway-stack";
import { SslLambdaStack } from "../lib/ssl-lambda-stack";

const app = new cdk.App();

// Configuration - Update these values with your own domain and AWS account details
const config = {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT || "YOUR-ACCOUNT-ID",
    region: process.env.CDK_DEFAULT_REGION || "us-east-1",
  },
  // IMPORTANT: Update these values before deploying
  domainName: process.env.DOMAIN_NAME || "api.example.com",
  hostedZoneName: process.env.HOSTED_ZONE_NAME || "example.com",
  // Optional: Add subject alternative names
  subjectAlternativeNames: process.env.SUBJECT_ALT_NAMES?.split(","),
  // Set to 'true' to skip stacks that require Route53 (for testing)
  skipDomainStacks: process.env.SKIP_DOMAIN_STACKS === "true",
};

if (!config.skipDomainStacks) {
  // Stack 1: Create ACM Certificate
  // This stack creates the SSL/TLS certificate with DNS validation
  const certStack = new CertificateStack(app, "CertificateStack", {
    env: config.env,
    domainName: config.domainName,
    hostedZoneName: config.hostedZoneName,
    subjectAlternativeNames: config.subjectAlternativeNames,
    description: "ACM Certificate with DNS validation",
    tags: {
      Environment: "Development",
      Project: "ACM-Certificate-Demo",
    },
  });

  // Stack 2: Create API Gateway with Custom Domain
  // This stack uses the certificate created above for a custom domain
  const apiStack = new ApiGatewayStack(app, "ApiGatewayStack", {
    env: config.env,
    certificate: certStack.certificate,
    domainName: config.domainName,
    hostedZone: certStack.hostedZone,
    description: "API Gateway with custom domain using ACM certificate",
    tags: {
      Environment: "Development",
      Project: "ACM-Certificate-Demo",
    },
  });

  // API Gateway stack depends on Certificate stack
  apiStack.addDependency(certStack);

  // Stack 3: Lambda Function for Making SSL API Calls
  // This stack demonstrates how to make HTTPS requests with SSL context
  const lambdaStack = new SslLambdaStack(app, "SslLambdaStack", {
    env: config.env,
    certificateArn: certStack.certificate.certificateArn,
    description: "Lambda functions for making SSL/TLS API calls",
    tags: {
      Environment: "Development",
      Project: "ACM-Certificate-Demo",
    },
  });

  // Add stack dependencies
  lambdaStack.addDependency(certStack);
} else {
  // Deploy only the Lambda stack for testing without domain requirements
  console.log(
    "Skipping domain-dependent stacks. Deploying only SslLambdaStack..."
  );

  new SslLambdaStack(app, "SslLambdaStack", {
    env: config.env,
    description: "Lambda functions for making SSL/TLS API calls",
    tags: {
      Environment: "Development",
      Project: "ACM-Certificate-Demo",
    },
  });
}

// Synthesize the app
app.synth();
