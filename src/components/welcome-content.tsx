'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';

export function WelcomeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  // Use default values for testing if URL params are not present
  const nombre = searchParams.get('nombre') || 'Participante de Prueba';
  const email = searchParams.get('email') || 'test@example.com';

  const handleStart = () => {
    // We must have an email to proceed
    if (email) {
      const params = new URLSearchParams();
      params.set('email', email);
      if (nombre) {
        params.set('nombre', nombre);
      }
      router.push(`/quiz?${params.toString()}`);
    } else {
      // This should not happen with the default value, but it's good practice
      alert('Email no proporcionado. No podemos continuar.');
    }
  };

  return (
    <Card className="w-full max-w-3xl">
      <CardHeader>
        <CardTitle className="font-headline text-3xl text-center" style={{ color: '#C9A15F' }}>
          Hola {nombre}, bienvenido(a)
        </CardTitle>
      </CardHeader>
      <CardContent className="text-left">
        <ScrollArea className="h-96 w-full p-4 border rounded-md">
            <p className="mb-4">Gracias por estar aquí. Antes de comenzar, quiero invitarte a tomarte este espacio como un regalo para ti. Ya diste un paso importante: decirle que sí a mirarte por dentro con más honestidad y cuidado.</p>
            <p className="mb-4">El Índice Kairológico de Coherencia no es un examen, no es una evaluación psicológica ni un test para juzgarte o señalar errores. Es un espejo suave y honesto que te ayudará a ver, con más claridad y sin filtros, cómo estás habitando tu vida por dentro.</p>
            <p className="mb-4">Te pido que busques un momento tranquilo, sin interrupciones, en el que puedas responder con calma y con tu atención presente. No necesitas prisa; solo apertura. Respira un poco antes de empezar. Suelta, por un instante, todo lo que no necesitas cargar en este momento. Este espacio es tuyo.</p>
            <p className="mb-4">Cada afirmación que encontrarás es una invitación a observarte con sinceridad. No se trata de responder “lo correcto”, ni lo que crees que deberías sentir, ni lo que otros esperan de ti. Se trata de expresar, con honestidad, cómo resuena cada enunciado en tu experiencia actual.</p>
            <p className="mb-4 font-bold">Para aprovechar mejor este proceso, te pido tres actitudes fundamentales:</p>
            <ol className="list-decimal list-inside mb-4 space-y-2">
                <li><strong>Honestidad contigo mismo.</strong> No hay respuestas buenas o malas. Solo hay verdad, y la verdad es siempre liberadora cuando se mira con amor.</li>
                <li><strong>Autoobservación.</strong> Mientras lees cada frase, nota tu respiración, tus emociones, tus pensamientos. No intentes cambiarlos; solo míralos.</li>
                <li><strong>Transparencia interior.</strong> Si algo duele, está bien. Si algo hace sentido, también está bien. Este cuestionario no te define: solo te muestra dónde estás hoy.</li>
            </ol>
            <p className="mb-4">Es importante que lo respondas de manera continua, sin largos intervalos entre preguntas. Esto ayuda a que tu respuesta sea más auténtica y que no intervenga el análisis excesivo. Responde desde lo que sientes, más que desde lo que piensas que “debería ser”.</p>
            <p className="mb-4">La escala es simple:</p>
            <p className="mb-2 text-center font-bold">1 significa “totalmente en desacuerdo”</p>
            <p className="mb-4 text-center font-bold">10 significa “totalmente de acuerdo”</p>
            <p className="mb-4">Elige el número que más se acerque a tu experiencia real en este momento. Por favor, no te juzgues mientras respondes. Todos cargamos historias, emociones, miedos, impulsos y deseos. Y todos, sin excepción, merecemos claridad, paz y presencia en nuestras vidas.</p>
            <p className="mb-4">Cuando termines el cuestionario, prepararemos un reporte personalizado para ti. Ese reporte te ayudará a comprender con mayor profundidad dónde estás, qué te pesa, qué te impulsa y qué está llamando a ser transformado en este momento de tu camino.</p>
            <p className="mb-4">Además, tendrás acceso a una sesión individual de 30 minutos directamente conmigo para revisar tus resultados, resolver dudas y conversar, 1 a 1, sobre lo que este proceso despertó en ti. No se trata solo de obtener un índice, sino de acompañarte a darle sentido.</p>
            <p className="mb-4">Gracias por abrir este espacio para ti. Gracias por la valentía de mirarte por dentro. Gracias por permitirte esta pausa que puede marcar un antes y un después en tu camino interior.</p>
            <p className="font-bold text-center">Este es tu momento.</p>
            <p className="font-bold text-center">Respira, abre el corazón… y comenzamos.</p>
        </ScrollArea>

        <div className="mt-6 text-center">
          <Button onClick={handleStart} size="lg">
            Comenzar Diagnóstico
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
