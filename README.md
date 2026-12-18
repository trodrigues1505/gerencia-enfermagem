# Gerência de Enfermagem

Sistema web/PWA para regulação e remoções hospitalares: fila por gravidade, planilha de remoções CROSS, livro de saída, tarefas de enfermagem, indicadores de gestão, auditoria e compartilhamento operacional.

> **Ambiente atual:** demonstração com dados fictícios. O selo pode ser desligado na **Central de venda e confiança** quando o ambiente passar a ser operação real.

## O que o produto faz

- **Operação:** Kanban/Lista de pacientes, prioridades, comentários, publicação para a equipe, Remoção, Livro de Saída e Ações.
- **Gestão:** Dashboard com fila viva, tempos por etapa, meta por gravidade, exceções, qualidade dos registros, frota e destinos.
- **Diretoria/TV:** visão agregada sem nomes, resumo executivo de uma página para imprimir/PDF e Modo TV com atualização a cada 30 segundos.
- **Confiança:** login individual, aprovação de cadastro, permissões por módulo, RLS no banco, auditoria de configurações/justificativas/acesso/exportações e WhatsApp agregado sem nomes como padrão.
- **Backup local:** download manual ou automático a cada 15–240 minutos enquanto o app estiver aberto, com status, lembrete de atraso e validação de arquivo sem restaurar nada.

## Como rodar localmente

Não há build do frontend principal. Sirva a pasta com qualquer servidor estático:

```bash
python3 -m http.server 8000
```

Depois abra `http://localhost:8000/`. O login e os dados dependem do Supabase configurado em `js/config.js`; sem sessão válida, a tela de login não expõe dados operacionais.

## Arquitetura

- Frontend estático/PWA em React 18 vendorizado, JavaScript compilado/`React.createElement`, CSS próprio e service worker.
- `remocao.html` é a planilha de remoções; `index.html` concentra Kanban, Dashboard, Diretoria, Livro, Ações, Profissionais e Histórico.
- Supabase: Auth, Postgres com RLS, Edge Functions para escrita, Realtime em tabelas operacionais.
- GitHub Pages publica o frontend. O backend versionado fica em repositório privado separado; migrations e Edge Functions não são aplicadas por este repositório.
- Bibliotecas vendorizadas e licenças: ver [`docs/DEPENDENCIAS.md`](docs/DEPENDENCIAS.md).

## Segurança e privacidade

- Nunca coloque senha, token de serviço ou dado real de paciente em issue, print ou commit.
- A chave pública do cliente no frontend não substitui RLS: toda tabela operacional deve manter policies restritivas e escrita mediada.
- WhatsApp detalhado contém nomes e dados de saúde; o padrão do modal é o resumo agregado sem nomes.
- Backup baixado contém dados operacionais/de saúde. Guarde em local aprovado pela instituição, com acesso restrito.
- Aviso operacional de privacidade, retenção configurável e limites: [`docs/PRIVACIDADE-E-SEGURANCA.md`](docs/PRIVACIDADE-E-SEGURANCA.md). Isso não substitui contrato, DPO/RIPD ou parecer jurídico.

## Limites conhecidos

- Backup automático só roda com o app aberto e admin logado. Backup com app fechado/PITR exige destino, retenção, custo e restauração testada.
- Diretoria/TV escondem nomes na tela; papel Diretoria separado no banco/RLS exige migration aprovada.
- MFA TOTP está disponível no provedor, mas não é forçado nesta versão. Ativação exige teste com conta descartável e plano de recuperação.
- Multiunidade, SSO, HL7/FHIR, escrita offline, domínio próprio e SLA comercial são decisões/projetos separados.
- Frontend sem fonte JSX/`package.json`: manutenção exige cuidado com arquivos monolíticos e testes de sintaxe/smoke.

## Documentação

- [`docs/IMPLANTACAO-E-ONBOARDING.md`](docs/IMPLANTACAO-E-ONBOARDING.md)
- [`docs/PRIVACIDADE-E-SEGURANCA.md`](docs/PRIVACIDADE-E-SEGURANCA.md)
- [`docs/SUPORTE.md`](docs/SUPORTE.md)
- [`docs/DEPENDENCIAS.md`](docs/DEPENDENCIAS.md)
- [`CHANGELOG.md`](CHANGELOG.md)

## Licença

Software proprietário. Ver [`LICENSE`](LICENSE). Bibliotecas de terceiros mantêm suas próprias licenças.
