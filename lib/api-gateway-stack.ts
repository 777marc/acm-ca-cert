import * as cdk from "aws-cdk-lib";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as route53 from "aws-cdk-lib/aws-route53";
import * as route53targets from "aws-cdk-lib/aws-route53-targets";
import * as lambda from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";

export interface ApiGatewayStackProps extends cdk.StackProps {
  /**
   * The ACM certificate to use for the custom domain
   */
  certificate: acm.ICertificate;

  /**
   * The custom domain name (e.g., 'api.example.com')
   */
  domainName: string;

  /**
   * The hosted zone for creating DNS records
   */
  hostedZone: route53.IHostedZone;
}

/**
 * Stack that creates an API Gateway with custom domain using ACM certificate
 */
export class ApiGatewayStack extends cdk.Stack {
  public readonly api: apigateway.RestApi;
  public readonly customDomain: apigateway.DomainName;

  constructor(scope: Construct, id: string, props: ApiGatewayStackProps) {
    super(scope, id, props);

    // Create a simple Lambda function for demo
    const demoFunction = new lambda.Function(this, "DemoFunction", {
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: "index.handler",
      code: lambda.Code.fromInline(`
        exports.handler = async (event) => {
          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              message: 'Hello from API Gateway with custom domain!',
              timestamp: new Date().toISOString(),
              path: event.path,
            }),
          };
        };
      `),
    });

    // Create REST API
    this.api = new apigateway.RestApi(this, "Api", {
      restApiName: "Secure API",
      description: "API Gateway with custom domain and ACM certificate",
      deployOptions: {
        stageName: "prod",
        tracingEnabled: true,
        loggingLevel: apigateway.MethodLoggingLevel.INFO,
        dataTraceEnabled: true,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
      },
    });

    // Add Lambda integration
    const integration = new apigateway.LambdaIntegration(demoFunction);
    this.api.root.addMethod("GET", integration);

    // Add /hello endpoint
    const helloResource = this.api.root.addResource("hello");
    helloResource.addMethod("GET", integration);

    // Add /status endpoint
    const statusResource = this.api.root.addResource("status");
    statusResource.addMethod("GET", integration);

    // Create custom domain with certificate
    this.customDomain = new apigateway.DomainName(this, "CustomDomain", {
      domainName: props.domainName,
      certificate: props.certificate,
      endpointType: apigateway.EndpointType.REGIONAL,
      securityPolicy: apigateway.SecurityPolicy.TLS_1_2,
    });

    // Map the custom domain to the API
    new apigateway.BasePathMapping(this, "BasePathMapping", {
      domainName: this.customDomain,
      restApi: this.api,
      stage: this.api.deploymentStage,
    });

    // Create Route53 A record for custom domain
    new route53.ARecord(this, "CustomDomainARecord", {
      zone: props.hostedZone,
      recordName: props.domainName,
      target: route53.RecordTarget.fromAlias(
        new route53targets.ApiGatewayDomain(this.customDomain)
      ),
    });

    // Outputs
    new cdk.CfnOutput(this, "ApiUrl", {
      value: this.api.url,
      description: "API Gateway URL",
    });

    new cdk.CfnOutput(this, "CustomDomainUrl", {
      value: `https://${props.domainName}`,
      description: "Custom Domain URL",
    });

    new cdk.CfnOutput(this, "ApiId", {
      value: this.api.restApiId,
      description: "API Gateway ID",
    });
  }
}
