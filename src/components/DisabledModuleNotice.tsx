import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Ban, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface DisabledModuleNoticeProps {
  title: string;
  description?: string;
}

const DisabledModuleNotice: React.FC<DisabledModuleNoticeProps> = ({
  title,
  description = 'Este módulo ha sido deshabilitado temporalmente por mantenimiento del sistema.',
}) => {
  const navigate = useNavigate();

  return (
    <div className="container mx-auto px-4 py-12 flex items-center justify-center min-h-[60vh]">
      <Card className="max-w-md w-full border-none bg-white/80 backdrop-blur-xl ring-1 ring-white/60 shadow-2xl shadow-gray-200/50 rounded-[2rem]">
        <CardContent className="p-8 text-center space-y-5">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
            <Ban className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-extrabold text-procarni-dark tracking-tight text-balance">
              {title}
            </h1>
            <p className="text-sm text-gray-500 text-pretty">{description}</p>
          </div>
          <Button
            type="button"
            onClick={() => navigate('/')}
            className="w-full h-11 rounded-2xl bg-procarni-blue hover:bg-procarni-blue/90 text-white font-bold gap-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al Inicio
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default DisabledModuleNotice;
