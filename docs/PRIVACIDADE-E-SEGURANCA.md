# Privacidade e segurança — aviso operacional

Este documento descreve o comportamento do produto. Não substitui contrato, nomeação de encarregado/DPO, RIPD, política institucional ou parecer jurídico.

## Finalidade

Regular remoções, acompanhar fila e ambulância, registrar saída/retorno, organizar tarefas e produzir indicadores agregados de gestão.

## Dados tratados

Identificação e dados de saúde necessários à remoção, horários, destino, gravidade, profissionais envolvidos, comentários operacionais, permissões e trilha de auditoria.

## Minimização

- Diretoria, Modo TV, resumo executivo e WhatsApp agregado não exibem nomes de pacientes.
- WhatsApp detalhado continua existindo para operação autorizada, com aviso LGPD e registro de auditoria.
- Backup local exclui contas/senhas/fotos de profissionais e a trilha de auditoria; ainda contém dados operacionais/de saúde e deve ficar em local aprovado.

## Contato e retenção

Contato do responsável e retenção declarada são configuráveis na Central de venda e confiança, neste aparelho. Publicar esses campos para todos os usuários exige campo no banco/migration aprovada. O texto de retenção não apaga dados automaticamente.

## Controles existentes

Login individual, aprovação de cadastro, senha temporária aleatória com troca obrigatória, permissões por módulo, RLS, escrita por Edge Functions, Verify JWT nas funções e auditoria de configurações, justificativas, acesso e exportações desta leva.

## Pendências que exigem decisão separada

- Papel Diretoria no banco/RLS.
- MFA obrigatório, com teste em conta descartável e recuperação aprovada.
- Backup servidor/PITR, RPO/RTO e restauração testada.
- Contrato, DPO/RIPD, retenção formal, suporte/SLA e domínio próprio.
