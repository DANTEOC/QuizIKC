import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Answers, Category } from "@/lib/types";
import { RefreshCw, Calendar } from "lucide-react";
import Link from 'next/link';

type QuizSummaryProps = {
  answers: Answers;
  onRetake: () => void;
  categories: Category[];
};

export function QuizSummary({ answers, onRetake, categories }: QuizSummaryProps) {

  const categoryScores = useMemo(() => {
    return categories.map(category => {
      const score = category.questions.reduce((sum, qId) => {
        return sum + (answers[qId] || 0);
      }, 0);
      return { name: category.name, score };
    });
  }, [answers, categories]);

  const totalScore = useMemo(() =>
    categoryScores.reduce((sum, item) => sum + item.score, 0),
    [categoryScores]
  );

  return (
    <Card className="w-full max-w-2xl animate-in fade-in-50 duration-500">
      <CardHeader className="text-center">
        <CardTitle className="font-headline text-3xl font-semibold italic" style={{color: '#C9A15F', fontSize: '36px'}}>Gracias</CardTitle>
        <CardDescription className="text-primary font-headline italic">Este es el resumen de tus resultados.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="text-center">
          <p className="text-lg text-primary font-headline">Puntuación Final</p>
          <div className="flex justify-center items-center my-4">
            <div className="flex h-32 w-32 items-center justify-center rounded-full bg-accent text-accent-foreground font-bold text-5xl">
              {totalScore}
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-center font-headline text-xl text-primary mb-4">Resultados por Categoría</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-headline text-primary">Categoría</TableHead>
                <TableHead className="text-right font-headline text-primary">Puntuación</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categoryScores.map((item) => (
                <TableRow key={item.name}>
                  <TableCell className="font-medium font-body">{item.name}</TableCell>
                  <TableCell className="text-right font-body font-bold">{item.score}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        
        <div className="mt-8 flex flex-col items-center gap-4">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" variant="outline" onClick={onRetake}>
                <RefreshCw className="mr-2 h-5 w-5" />
                Volver a empezar
              </Button>
              <Link href="https://tidycal.com/javierdelagarza/cita" target="_blank" rel="noopener noreferrer">
                <Button size="lg" className="scale-110">
                  <Calendar className="mr-2 h-5 w-5" />
                  Agendar mi cita con Javier de la Garza
                </Button>
              </Link>
          </div>
          <p className="text-center text-xs text-muted-foreground mt-4">
            Estas instrucciones te llegarán a tu email para que puedas Agendar más adelante.
          </p>
        </div>

      </CardContent>
    </Card>
  );
}
