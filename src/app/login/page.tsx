
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useAuth, useFirebase, FirestorePermissionError, errorEmitter } from '@/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { doc, setDoc } from 'firebase/firestore';


const formSchema = z.object({
  email: z.string().email('Por favor, introduce un correo electrónico válido.'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres.'),
});

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const auth = useAuth();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onFormSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, values.email, values.password);
        toast({ title: 'Inicio de sesión exitoso' });
        router.push('/');
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
        
        // ** SIMULATION: Assign 'paid' role on registration **
        // In a real app, this would be handled by a backend function after payment.
        const userDocRef = doc(firestore, 'users', userCredential.user.uid);
        const userData = { 
          email: userCredential.user.email,
          role: 'paid' 
        };

        // Use non-blocking setDoc with custom error handling
        setDoc(userDocRef, userData)
          .then(() => {
            toast({ title: 'Registro exitoso' });
            router.push('/');
          })
          .catch((serverError) => {
            // Create and emit a contextual permission error for debugging
            const permissionError = new FirestorePermissionError({
              path: userDocRef.path,
              operation: 'create',
              requestResourceData: userData,
            });
            errorEmitter.emit('permission-error', permissionError);
            
            // Also show a generic error to the user
            toast({
              title: 'Error de registro',
              description: 'No se pudo crear el perfil de usuario. Contacta al soporte.',
              variant: 'destructive',
            });
            setIsSubmitting(false);
          });
      }
    } catch (error: any) {
      console.error(error); // Keep this for login/generic auth errors
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-md">
        <CardHeader>
            <CardTitle className="font-headline text-2xl text-center" style={{color: '#C9A15F'}}>
            {isLogin ? 'Iniciar Sesión' : 'Crear Cuenta'}
            </CardTitle>
            <CardDescription className="font-body text-primary text-center">
            {isLogin ? 'Accede a tu cuenta para continuar.' : 'Crea una cuenta para acceder al diagnóstico.'}
            </CardDescription>
        </CardHeader>
        <CardContent>
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onFormSubmit)} className="space-y-6">
                <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel className="font-body text-primary">Email</FormLabel>
                    <FormControl>
                        <Input type="email" placeholder="tu.email@ejemplo.com" {...field} disabled={isSubmitting} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel className="font-body text-primary">Contraseña</FormLabel>
                    <FormControl>
                        <Input type="password" placeholder="••••••••" {...field} disabled={isSubmitting}/>
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Procesando...' : (isLogin ? 'Entrar' : 'Registrarse')}
                </Button>
            </form>
            </Form>
            <div className="mt-4 text-center text-sm">
            {isLogin ? '¿No tienes una cuenta?' : '¿Ya tienes una cuenta?'}
            <Button variant="link" onClick={() => setIsLogin(!isLogin)} disabled={isSubmitting}>
                {isLogin ? 'Regístrate' : 'Inicia Sesión'}
            </Button>
            </div>
        </CardContent>
        </Card>
    </div>
  );
}
