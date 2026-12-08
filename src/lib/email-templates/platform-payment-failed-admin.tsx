import * as React from 'react'
import { Html, Preview, Heading, Text, Button, Section, Body, Container } from '@react-email/components'
import { Head, styles, brandedButton } from './_modo-brand'
import type { TemplateEntry } from './registry'

interface Props {
  clinicName?: string
  practitionerName?: string
  practitionerEmail?: string
  practitionerPhone?: string
  amountFormatted?: string
  attemptCount?: number
  failureReason?: string
  stripeInvoiceId?: string
  hostedInvoiceUrl?: string | null
}

const Email = ({ clinicName = 'Unknown clinic', practitionerName = 'Not provided',
  practitionerEmail = 'Not provided', practitionerPhone = 'Not provided',
  amountFormatted = '£0.00', attemptCount = 1, failureReason = 'Payment failed',
  stripeInvoiceId = '', hostedInvoiceUrl }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{clinicName}: MODO subscription payment of {amountFormatted} failed</Preview>
    <Body style={{ ...styles.main, backgroundColor: '#ffffff' }}>
    <Container style={styles.container}>
      <Text style={styles.muted}>MODO — platform admin notification</Text>
      <Heading as="h1" style={styles.h1}>Subscription payment failed</Heading>
      <Text style={styles.text}><strong>{clinicName}</strong> has a failed MODO subscription payment.</Text>
      <Text style={styles.text}>
        Practitioner: {practitionerName}<br />
        Email: {practitionerEmail}<br />
        Phone: {practitionerPhone}<br />
        Amount due: {amountFormatted}<br />
        Collection attempt: {attemptCount}<br />
        Reason: {failureReason}<br />
        Stripe invoice: {stripeInvoiceId}
      </Text>
      <Text style={styles.text}>
        Existing payment-access rules remain in effect: dashboard access is locked until payment is recovered,
        and public booking access has a three-day grace period from the first failed collection.
        Further attempts do not restart it. Exempt accounts retain their existing exemption.
      </Text>
      {hostedInvoiceUrl && <Section style={styles.buttonWrap}>
        <Button href={hostedInvoiceUrl} style={brandedButton()}>View outstanding invoice</Button>
      </Section>}
    </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (data: Record<string, unknown>) =>
    `MODO payment failed — ${data['clinicName'] || 'Unknown clinic'} — ${data['amountFormatted'] || ''}`,
  displayName: 'Subscription payment failed (platform admins)',
  previewData: { clinicName: 'Example Clinic', practitionerName: 'Sam', amountFormatted: '£39.99', attemptCount: 1 },
} satisfies TemplateEntry