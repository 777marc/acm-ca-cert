import * as cdk from "aws-cdk-lib";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as route53 from "aws-cdk-lib/aws-route53";
import { Construct } from "constructs";

export interface CertificateStackProps extends cdk.StackProps {
  /**
   * The domain name for the certificate (e.g., 'api.example.com')
   */
  domainName: string;

  /**
   * The hosted zone domain name (e.g., 'example.com')
   */
  hostedZoneName: string;

  /**
   * Optional: Subject alternative names for the certificate
   */
  subjectAlternativeNames?: string[];
}

/**
 * Stack that creates an ACM certificate with DNS validation
 */
export class CertificateStack extends cdk.Stack {
  public readonly certificate: acm.Certificate;
  public readonly hostedZone: route53.IHostedZone;

  constructor(scope: Construct, id: string, props: CertificateStackProps) {
    super(scope, id, props);

    // Look up existing hosted zone
    this.hostedZone = route53.HostedZone.fromLookup(this, "HostedZone", {
      domainName: props.hostedZoneName,
    });

    // Create ACM certificate with DNS validation
    this.certificate = new acm.Certificate(this, "Certificate", {
      domainName: props.domainName,
      subjectAlternativeNames: props.subjectAlternativeNames,
      validation: acm.CertificateValidation.fromDns(this.hostedZone),
    });

    // Output the certificate ARN
    new cdk.CfnOutput(this, "CertificateArn", {
      value: this.certificate.certificateArn,
      description: "ACM Certificate ARN",
      exportName: `${this.stackName}-CertificateArn`,
    });

    new cdk.CfnOutput(this, "DomainName", {
      value: props.domainName,
      description: "Certificate Domain Name",
    });
  }
}
