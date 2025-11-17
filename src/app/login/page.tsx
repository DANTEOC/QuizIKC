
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
  firstName: z.string().min(2, "El nombre debe tener al menos 2 caracteres.").optional(),
  lastName: z.string().min(2, "El apellido debe tener al menos 2 caracteres.").optional(),
  whatsapp: z.string().min(10, "El número de WhatsApp debe ser válido.").optional(),
}).refine(data => {
    if (data.isLogin) return true;
    return !!data.firstName && !!data.lastName && !!data.whatsapp;
}, {
    message: "Todos los campos son requeridos para el registro.",
    path: ['firstName'], // You can pick any field to display the error
});

// We need a little hack to add a property to the form data
const extendedFormSchema = formSchema.extend({
    isLogin: z.boolean().default(true),
});

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const auth = useAuth();
  const { firestore } = useFirebase();
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<z.infer<typeof extendedFormSchema>>({
    resolver: zodResolver(extendedFormSchema),
    defaultValues: {
      email: '',
      password: '',
      firstName: '',
      lastName: '',
      whatsapp: '',
      isLogin: true,
    },
    context: {
        isLogin: isLogin
    }
  });

  // Watch the isLogin state and update the form context
  React.useEffect(() => {
    form.setValue('isLogin', isLogin);
  }, [isLogin, form]);


  const onFormSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, values.email, values.password);
        toast({ title: 'Inicio de sesión exitoso' });
        router.push('/');
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
        
        const userDocRef = doc(firestore, 'users', userCredential.user.uid);
        // We can assert that these values exist because of the .refine check
        const userData = { 
          email: userCredential.user.email,
          role: 'user',
          firstName: values.firstName!,
          lastName: values.lastName!,
          whatsapp: values.whatsapp!,
        };

        setDoc(userDocRef, userData)
          .then(() => {
            toast({ title: 'Registro exitoso', description: 'Ahora puedes realizar el pago para acceder.' });
            router.push('/');
          })
          .catch((serverError) => {
            const permissionError = new FirestorePermissionError({
              path: userDocRef.path,
              operation: 'create',
              requestResourceData: userData,
            });
            errorEmitter.emit('permission-error', permissionError);
            
            toast({
              title: 'Error de registro',
              description: 'No se pudo crear el perfil de usuario. Contacta al soporte.',
              variant: 'destructive',
            });
            setIsSubmitting(false);
          });
      }
    } catch (error: any) {
      console.error(error); 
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
        <Card className="w-full max-w-lg">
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
            <form onSubmit={form.handleSubmit(onFormSubmit)} className="space-y-4">
                
                {!isLogin && (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="firstName"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="font-body text-primary">Nombre</FormLabel>
                                    <FormControl>
                                    <Input placeholder="Tu nombre" {...field} disabled={isSubmitting} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="lastName"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="font-body text-primary">Apellidos</FormLabel>
                                    <FormControl>
                                    <Input placeholder="Tus apellidos" {...field} disabled={isSubmitting} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                        </div>
                         <FormField
                            control={form.control}
                            name="whatsapp"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel className="font-body text-primary">WhatsApp</FormLabel>
                                <FormControl>
                                    <Input type="tel" placeholder="Tu número de WhatsApp" {...field} disabled={isSubmitting} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                    </>
                )}
                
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
