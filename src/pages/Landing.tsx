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
              <Link to="/register">
                <Button size="lg" variant="secondary" className="w-full sm:w-auto text-lg px-8">
                  Зарегистрироваться
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline" className="w-full sm:w-auto text-lg px-8 border-primary-foreground/20 text-primary-foreground hover:bg-primary-foreground/10">
                  Войти в систему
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

      {/* Roles Section */}
      <section className="py-16 px-4 bg-muted/50">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Выберите роль</h2>
            <p className="text-lg text-muted-foreground">
              Зарегистрируйтесь в системе для участия в выставке
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Card className="shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <CardTitle className="text-2xl">Участник</CardTitle>
                <CardDescription className="text-base">
                  Посетители и представители компаний
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-success mr-2 flex-shrink-0 mt-0.5" />
                    <span>Доступ к выставочным зонам</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-success mr-2 flex-shrink-0 mt-0.5" />
                    <span>Участие в конференциях</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-success mr-2 flex-shrink-0 mt-0.5" />
                    <span>Электронный билет с QR-кодом</span>
                  </li>
                </ul>
                <Link to="/register" className="block">
                  <Button className="w-full">Зарегистрироваться</Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="shadow-lg hover:shadow-xl transition-shadow border-primary/20">
              <CardHeader>
                <CardTitle className="text-2xl">VIP участник</CardTitle>
                <CardDescription className="text-base">
                  Расширенный доступ к мероприятиям
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-success mr-2 flex-shrink-0 mt-0.5" />
                    <span>Все преимущества участника</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-success mr-2 flex-shrink-0 mt-0.5" />
                    <span>Доступ к VIP-зонам</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-success mr-2 flex-shrink-0 mt-0.5" />
                    <span>Расширенное расписание посещений</span>
                  </li>
                </ul>
                <Link to="/register" className="block">
                  <Button className="w-full">Зарегистрироваться</Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <CardTitle className="text-2xl">Волонтер</CardTitle>
                <CardDescription className="text-base">
                  Помощь в организации выставки
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-success mr-2 flex-shrink-0 mt-0.5" />
                    <span>Помощь участникам</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-success mr-2 flex-shrink-0 mt-0.5" />
                    <span>Валидация билетов</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-success mr-2 flex-shrink-0 mt-0.5" />
                    <span>Доступ к веб-сканеру</span>
                  </li>
                </ul>
                <Link to="/register" className="block">
                  <Button className="w-full">Зарегистрироваться</Button>
                </Link>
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
