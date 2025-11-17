import {
    Body,
    Container,
    Head,
    Heading,
    Hr,
    Html,
    Link,
    Preview,
    Section,
    Text,
  } from '@react-email/components';
  import * as React from 'react';
  
  interface ResultsEmailProps {
    name: string;
    totalScore: number;
    categoryScores: { name: string; score: number }[];
    questionsAndAnswers: { text: string; answer: number | string }[];
    forAdmin: boolean;
    userInfo?: {
        firstName: string;
        lastName: string;
        whatsapp: string;
        email: string;
    };
  }
  
  export const ResultsEmail = ({
    name,
    totalScore,
    categoryScores,
    questionsAndAnswers,
    forAdmin,
    userInfo,
  }: ResultsEmailProps) => (
    <Html>
      <Head />
      <Preview>Resultados del Diagnóstico de Coherencia</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Diagnóstico de Coherencia</Heading>
          
          <Text style={paragraph}>
            Hola {name},
          </Text>
          <Text style={paragraph}>
            {forAdmin
              ? 'Un usuario ha completado el diagnóstico. Aquí están los detalles:'
              : 'Gracias por completar el Diagnóstico de Coherencia. A continuación, te compartimos un resumen de tus resultados y el siguiente paso recomendado.'}
          </Text>
          
          <Section style={summarySection}>
            <Heading as="h2" style={subheading}>Resumen de Puntuación</Heading>
            <Text style={scoreText}>Puntuación Final: <strong>{totalScore}</strong></Text>
            
            <table style={table} cellPadding="0" cellSpacing="0">
              <thead>
                <tr>
                  <th style={tableHeader}>Categoría</th>
                  <th style={tableHeaderScore}>Puntuación</th>
                </tr>
              </thead>
              <tbody>
                {categoryScores.map((cat, index) => (
                  <tr key={cat.name} style={index % 2 === 0 ? tableRowEven : tableRowOdd}>
                    <td style={tableCell}>{cat.name}</td>
                    <td style={tableCellScore}>{cat.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>

          {!forAdmin && (
            <>
                <Hr style={hr} />
                <Section style={{textAlign: 'center', padding: '0 20px'}}>
                    <Heading as="h2" style={subheading}>¿Listo para el siguiente paso?</Heading>
                    <Text style={paragraph}>
                        Ahora que tienes tus resultados, el siguiente paso es tener una conversación para explorarlos en profundidad.
                    </Text>
                    <Link
                        href="https://tidycal.com/javierdelagarza/cita"
                        style={button}
                    >
                        Agendar mi cita con Javier de la Garza
                    </Link>
                </Section>
            </>
          )}
  
          {forAdmin && (
            <>
              <Hr style={hr} />
              <Section>
                <Heading as="h2" style={subheading}>Información del Usuario</Heading>
                <Text style={userInfoText}><strong>Nombre:</strong> {userInfo?.firstName} {userInfo?.lastName}</Text>
                <Text style={userInfoText}><strong>Email:</strong> {userInfo?.email}</Text>
                <Text style={userInfoText}><strong>WhatsApp:</strong> {userInfo?.whatsapp}</Text>
              </Section>
              <Hr style={hr} />
              <Section>
                <Heading as="h2" style={subheading}>Respuestas Detalladas</Heading>
                {questionsAndAnswers.map((item, index) => (
                  <div key={index} style={qaBlock}>
                    <Text style={questionText}><strong>P{index + 1}:</strong> {item.text}</Text>
                    <Text style={answerText}><strong>Respuesta:</strong> {item.answer}</Text>
                  </div>
                ))}
              </Section>
            </>
          )}
          
          <Hr style={hr} />
          <Text style={footer}>Javier De La Garza - Brújula Kairológica</Text>
        </Container>
      </Body>
    </Html>
  );
  
  const main = {
    backgroundColor: '#f6f9fc',
    fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
  };
  
  const container = {
    backgroundColor: '#ffffff',
    margin: '0 auto',
    padding: '20px 0 48px',
    marginBottom: '64px',
    border: '1px solid #e6ebf1',
    borderRadius: '5px',
  };
  
  const heading = {
    fontFamily: "'Cormorant Garamond', serif",
    color: '#C9A15F',
    fontSize: '28px',
    fontWeight: '600' as const,
    textAlign: 'center' as const,
    margin: '30px 0',
  };

  const subheading = {
    fontFamily: "'Cormorant Garamond', serif",
    color: '#454545',
    fontSize: '22px',
    fontWeight: '600' as const,
    textAlign: 'center' as const,
    margin: '20px 0',
  };
  
  const paragraph = {
    color: '#525f7f',
    fontSize: '16px',
    lineHeight: '24px',
    textAlign: 'left' as const,
    padding: '0 20px',
  };

  const summarySection = {
    padding: '0 20px',
  };

  const scoreText = {
    ...paragraph,
    textAlign: 'center' as const,
    fontSize: '18px',
    fontWeight: 'bold' as const,
    color: '#454545',
  };

  const table = {
    width: '100%',
    borderCollapse: 'collapse' as const,
    marginTop: '20px',
  };

  const tableHeader = {
    padding: '8px',
    borderBottom: '1px solid #ddd',
    textAlign: 'left' as const,
    fontFamily: "'Lato', sans-serif",
    color: '#454545',
  };

  const tableHeaderScore = {
    ...tableHeader,
    textAlign: 'right' as const,
  };
  
  const tableRowEven = {
    backgroundColor: '#f9f9f9',
  };

  const tableRowOdd = {
    backgroundColor: '#ffffff',
  };

  const tableCell = {
    padding: '8px',
    fontFamily: "'Lato', sans-serif",
    fontSize: '14px',
  };
  
  const tableCellScore = {
    ...tableCell,
    textAlign: 'right' as const,
    fontWeight: 'bold' as const,
  };

  const userInfoText = {
    ...paragraph,
    margin: '4px 0',
  };
  
  const qaBlock = {
    marginBottom: '16px',
    padding: '0 20px',
  };

  const questionText = {
    fontSize: '14px',
    color: '#333',
    margin: '0 0 4px 0',
  };
  
  const answerText = {
    fontSize: '14px',
    color: '#555',
    margin: '0',
    fontWeight: 'bold' as const,
  };
  
  const hr = {
    borderColor: '#e6ebf1',
    margin: '20px 0',
  };
  
  const button = {
    backgroundColor: '#C9A15F',
    borderRadius: '3px',
    color: '#fff',
    fontSize: '16px',
    textDecoration: 'none',
    textAlign: 'center' as const,
    display: 'inline-block',
    padding: '12px 20px',
    margin: '20px auto',
  };

  const footer = {
    color: '#8898aa',
    fontSize: '12px',
    lineHeight: '16px',
    textAlign: 'center' as const,
  };
  
