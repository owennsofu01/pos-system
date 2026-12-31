import { customerRepository } from "../repositories/customerRepository";
import { AppError } from "../utils/AppError";
import { Customer } from "../types/domain";

export const customerService = {
  list: (): Promise<Customer[]> => customerRepository.findAll(),
  async create(data: { name: string; phone: string; email: string }): Promise<Customer> {
    const digits = (s: string) => s.replace(/\D/g, "");
    if (digits(data.phone)) {
      const same = (await customerRepository.findAll()).find(c => digits(c.phone) === digits(data.phone));
      if (same) throw AppError.conflict(`${same.name} already has that phone number.`);
    }
    return customerRepository.create(data);
  },
  remove: (id: number): Promise<void> => customerRepository.remove(id)
};
