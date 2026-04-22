import type { ListProposalsFilters } from '../../src/application/dto/proposal-dto';
import type { PricingTableRepository } from '../../src/application/ports/pricing-table-repository';
import type {
  ProposalListResult,
  ProposalRepository,
} from '../../src/application/ports/proposal-repository';
import type { PricingTableEntry } from '../../src/domain/pricing/pricing-table-entry';
import { type Proposal, ensureProposalVersionMatches } from '../../src/domain/proposal/proposal';

const compareBy = {
  criado_em: (a: Proposal, b: Proposal) => a.createdAt.getTime() - b.createdAt.getTime(),
  cliente: (a: Proposal, b: Proposal) => a.client.localeCompare(b.client),
  data_inicio: (a: Proposal, b: Proposal) => a.startDate.getTime() - b.startDate.getTime(),
  status: (a: Proposal, b: Proposal) => a.status.localeCompare(b.status),
} as const;

export class InMemoryProposalRepository implements ProposalRepository {
  private readonly proposals = new Map<string, Proposal>();

  public async save(proposal: Proposal): Promise<void> {
    const existing = this.proposals.get(proposal.id);

    if (existing) {
      ensureProposalVersionMatches(existing.version, proposal.version);
      this.proposals.set(proposal.id, proposal.clone({ version: existing.version + 1 }));
      return;
    }

    this.proposals.set(proposal.id, proposal.clone({ version: 1 }));
  }

  public async findById(id: string): Promise<Proposal | null> {
    return this.proposals.get(id) ?? null;
  }

  public async list(filters: ListProposalsFilters): Promise<ProposalListResult> {
    const pagina = filters.pagina ?? 1;
    const limite = filters.limite ?? 20;
    const ordenarPor = filters.ordenar_por ?? 'criado_em';
    const ordem = filters.ordem ?? 'desc';

    const filtered = [...this.proposals.values()].filter((proposal) => {
      if (filters.status && proposal.status !== filters.status) {
        return false;
      }

      if (
        filters.cliente &&
        !proposal.client.toLowerCase().includes(filters.cliente.toLowerCase())
      ) {
        return false;
      }

      if (
        filters.data_inicio &&
        proposal.startDate < new Date(`${filters.data_inicio}T00:00:00.000Z`)
      ) {
        return false;
      }

      if (filters.data_fim && proposal.endDate > new Date(`${filters.data_fim}T00:00:00.000Z`)) {
        return false;
      }

      return true;
    });

    filtered.sort(compareBy[ordenarPor]);

    if (ordem === 'desc') {
      filtered.reverse();
    }

    const offset = (pagina - 1) * limite;

    return {
      items: filtered.slice(offset, offset + limite),
      totalItems: filtered.length,
    };
  }
}

export class InMemoryPricingTableRepository implements PricingTableRepository {
  public constructor(private readonly pricingTable: PricingTableEntry[]) {}

  public async getCurrentTable(): Promise<PricingTableEntry[]> {
    return this.pricingTable;
  }
}
