import * as React from 'react';

  interface ResultsEmailProps {
    name: string;
    totalScore: number;
    questionsAndAnswers: { text: string; answer: string }[];
    forAdmin: boolean;
    userInfo?: {
        nombre: string;
        email: string;
    };
  }
  
  // Estilos en línea para máxima compatibilidad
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
    fontWeight: 600,
    textAlign: 'center' as const,
    margin: '30px 0',
  };

  const subheading = {
    fontFamily: "'Cormorant Garamond', serif",
    color: '#454545',
    fontSize: '22px',
    fontWeight: 600,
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


  export const ResultsEmail = ({
    name,
    totalScore,
    questionsAndAnswers,
    forAdmin,
    userInfo,
  }: ResultsEmailProps) => (
    <html lang="es">
      <head>
        <title>Resultados del Diagnóstico de Coherencia</title>
      </head>
      <body style={main}>
        <div style={container}>
          <h1 style={heading}>Diagnóstico de Coherencia</h1>
          
          <p style={paragraph}>
            Hola {name},
          </p>
          <p style={paragraph}>
            {forAdmin
              ? 'Un usuario ha completado el diagnóstico. Aquí están los detalles:'
              : 'Gracias por completar el Diagnóstico de Coherencia. A continuación, te compartimos un resumen de tus resultados y el siguiente paso recomendado.'}
          </p>
          
          <div style={summarySection}>
            <h2 style={subheading}>Resumen de Puntuación</h2>
            <p style={scoreText}>Puntuación Final: <strong>{totalScore}</strong></p>
          </div>

          {!forAdmin && (
            <>
                <hr style={hr} />
                <div style={{textAlign: 'center', padding: '0 20px'}}>
                    <h2 style={subheading}>¿Listo para el siguiente paso?</h2>
                    <p style={paragraph}>
                        Ahora que tienes tus resultados, el siguiente paso es tener una conversación para explorarlos en profundidad.
                    </p>
                    <a
                        href="https://tidycal.com/javierdelagarza/cita"
                        style={button}
                    >
                        Agendar mi cita con Javier de la Garza
                    </a>
                </div>
            </>
          )}
  
          {forAdmin && (
            <>
              <hr style={hr} />
              <div>
                <h2 style={subheading}>Información del Usuario</h2>
                <p style={userInfoText}><strong>Nombre:</strong> {userInfo?.nombre}</p>
                <p style={userInfoText}><strong>Email:</strong> {userInfo?.email}</p>
              </div>
              <hr style={hr} />
              <div>
                <h2 style={subheading}>Respuestas Detalladas</h2>
                {questionsAndAnswers.map((item, index) => (
                  <div key={index} style={qaBlock}>
                    <p style={questionText}><strong>P{index + 1}:</strong> {item.text}</p>
                    <p style={answerText}><strong>Respuesta:</strong> {item.answer}</p>
                  </div>
                ))}
              </div>
            </>
          )}
          
          <hr style={hr} />
          <p style={footer}>Javier De La Garza - Brújula Kairológica</p>
        </div>
      </body>
    </html>
  );
