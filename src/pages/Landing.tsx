import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, Users, Shield, QrCode, CheckCircle, Trophy } from 'lucide-react';

const Landing = () => {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative gradient-hero text-primary-foreground py-20 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center space-y-6">
            <h1 className="text-5xl md:text-6xl font-bold tracking-tight">
              TEXPO 2025
            </h1>
            <p className="text-xl md:text-2xl text-primary-foreground/90 max-w-3xl mx-auto">
              Международная технологическая выставка
            </p>
            <p className="text-lg text-primary-foreground/80 max-w-2xl mx-auto">
              15-20 марта 2025 • Москва, МВЦ "Крокус Экспо"
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
              <Link to="/login">
                <Button size="lg" variant="secondary" className="w-full sm:w-auto text-lg px-8">
                  Войти
                </Button>
              </Link>
              <Link to="/register">
                <Button size="lg" variant="secondary" className="w-full sm:w-auto text-lg px-8">
                  Зарегистрироваться
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-4 bg-background">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">О выставке</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Крупнейшее событие года в сфере технологий и инноваций
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
            <Card className="gradient-card shadow-md">
              <CardHeader>
                <Users className="w-12 h-12 text-primary mb-2" />
                <CardTitle>5000+ участников</CardTitle>
                <CardDescription>
                  Профессионалы из 45 стран мира
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="gradient-card shadow-md">
              <CardHeader>
                <Trophy className="w-12 h-12 text-primary mb-2" />
                <CardTitle>200+ компаний</CardTitle>
                <CardDescription>
                  Ведущие технологические компании и стартапы
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="gradient-card shadow-md">
              <CardHeader>
                <Calendar className="w-12 h-12 text-primary mb-2" />
                <CardTitle>6 дней</CardTitle>
                <CardDescription>
                  Насыщенная программа мероприятий
                </CardDescription>
              </CardHeader>
            </Card>
          </div>

          {/* Digital Ecosystem Features */}
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Цифровая экосистема</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Современная система управления участниками
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <Card className="shadow-lg">
              <CardHeader>
                <QrCode className="w-10 h-10 text-accent mb-2" />
                <CardTitle>Электронные билеты</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  QR-коды для быстрого входа на выставку. Моментальная валидация билетов через веб-сканер.
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <CheckCircle className="w-10 h-10 text-success mb-2" />
                <CardTitle>Онлайн регистрация</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Простая многошаговая форма регистрации. Отслеживание статуса заявки в личном кабинете.
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <Shield className="w-10 h-10 text-primary mb-2" />
                <CardTitle>Ролевая система</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Гибкое управление правами доступа. Различные роли: участники, волонтеры, администраторы.
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <Users className="w-10 h-10 text-accent mb-2" />
                <CardTitle>Личный кабинет</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Управление своей заявкой, загрузка документов, получение электронного билета.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>


      {/* Footer */}
      <footer className="bg-card py-8 px-4 border-t">
        <div className="container mx-auto max-w-6xl text-center text-muted-foreground">
          <p>© 2025 TEXPO. Все права защищены.</p>
          <p className="mt-2">Цифровая экосистема управления выставкой</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
