# Tamanduá Nutri - PRD (Product Requirements Document)

## Problema Original
Aplicativo de manejo nutricional exclusivo para tamanduás (Pilosa), para uso interno em zoológico, com foco em cálculo de consumo energético diário, ajuste de dietas e controle de volume alimentar.

## User Persona
- **Tratadores de Zoológico**: Necessitam calcular rapidamente dietas diárias
- **Veterinários**: Precisam ajustar alimentação baseada em condição física do animal

## Requisitos Core (Estáticos)
- NED Formula: `49 × peso^0.75 × FA`
- Fatores de Atividade: Adulto(1), Manutenção(2), Jovem/Doente(3)
- Capacidade Estomacal: 25-50 ml/kg
- Ingredientes pré-cadastrados com valores fixos
- Receitas: Sucedâneo (1079 kcal) e Papa de Tamanduá (1409 kcal)
- Ajuste de receitas por escala proporcional

## Funcionalidades Implementadas (Jan 2026)
- [x] Dashboard com tema escuro e imagem de tamanduá
- [x] Cadastro e gestão de animais (CRUD)
- [x] Calculadora de NED com seleção de FA
- [x] Distribuição energética via sliders (sucedâneo, papa, leite, rações)
- [x] Gauge de volume com alertas >50ml/kg
- [x] Diluição de leites com proporção ajustável
- [x] Escala de receitas por fator proporcional
- [x] Histórico de cálculos com filtros
- [x] Interface mobile-friendly com navegação bottom tab
- [x] Todo em Português Brasileiro

## Stack Técnico
- Frontend: React + Shadcn UI + Tailwind
- Backend: FastAPI + MongoDB
- Tema: "Nocturnal Earth" (dark mode)

## Backlog P0/P1/P2
- P1: Exportar relatórios em PDF
- P1: Múltiplas refeições por dia com fracionamento
- P2: Gráficos de evolução de peso
- P2: Alertas de estoque de ingredientes

## Próximos Passos
1. Validar com tratadores reais
2. Adicionar mais receitas se necessário
3. Considerar integração com sistema de estoque do zoológico
