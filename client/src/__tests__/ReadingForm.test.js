import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import ReadingForm from '../components/ReadingForm';
import * as api from '../api';

// Mock the API module
jest.mock('../api');

const noop = () => {};

describe('ReadingForm – validation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders all fields', () => {
    render(<ReadingForm onSaved={noop} onCancel={noop} />);
    expect(screen.getByLabelText(/date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/time slot/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/blood glucose/i)).toBeInTheDocument();
  });

  it('shows error when value is empty', async () => {
    render(<ReadingForm onSaved={noop} onCancel={noop} />);
    // Clear value field (it's empty by default) and submit
    const submitBtn = screen.getByRole('button', { name: /add reading/i });
    fireEvent.click(submitBtn);
    expect(await screen.findByText(/please enter a glucose value/i)).toBeInTheDocument();
  });

  it('shows error for value below 40', async () => {
    render(<ReadingForm onSaved={noop} onCancel={noop} />);
    const valueInput = screen.getByLabelText(/blood glucose/i);
    await userEvent.clear(valueInput);
    await userEvent.type(valueInput, '30');
    fireEvent.click(screen.getByRole('button', { name: /add reading/i }));
    expect(await screen.findByText(/between 40 and 600/i)).toBeInTheDocument();
  });

  it('shows error for value above 600', async () => {
    render(<ReadingForm onSaved={noop} onCancel={noop} />);
    const valueInput = screen.getByLabelText(/blood glucose/i);
    await userEvent.clear(valueInput);
    await userEvent.type(valueInput, '700');
    fireEvent.click(screen.getByRole('button', { name: /add reading/i }));
    expect(await screen.findByText(/between 40 and 600/i)).toBeInTheDocument();
  });

  it('shows error for future date', async () => {
    render(<ReadingForm onSaved={noop} onCancel={noop} />);
    const dateInput = screen.getByLabelText(/date/i);
    fireEvent.change(dateInput, { target: { value: '2099-01-01' } });
    const valueInput = screen.getByLabelText(/blood glucose/i);
    await userEvent.type(valueInput, '95');
    fireEvent.click(screen.getByRole('button', { name: /add reading/i }));
    expect(await screen.findByText(/cannot be in the future/i)).toBeInTheDocument();
  });

  it('calls apiCreateReading with correct data on valid submit', async () => {
    api.apiCreateReading.mockResolvedValueOnce({
      id: 1, date: '2026-10-01', slot: 'morning_fasting', value: 95,
      slotLabel: 'Morning (fasting)', createdAt: '', updatedAt: '',
    });

    const onSaved = jest.fn();
    render(<ReadingForm onSaved={onSaved} onCancel={noop} />);

    const dateInput  = screen.getByLabelText(/date/i);
    const valueInput = screen.getByLabelText(/blood glucose/i);

    fireEvent.change(dateInput, { target: { value: '2026-10-01' } });
    await userEvent.clear(valueInput);
    await userEvent.type(valueInput, '95');

    fireEvent.click(screen.getByRole('button', { name: /add reading/i }));

    await waitFor(() => expect(api.apiCreateReading).toHaveBeenCalledWith({
      date: '2026-10-01',
      slot: 'morning_fasting',
      value: 95,
    }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
  });

  it('shows API error message when request fails', async () => {
    api.apiCreateReading.mockRejectedValueOnce({
      response: { data: { error: 'You already have a Morning (fasting) reading for this date.' } },
    });

    render(<ReadingForm onSaved={noop} onCancel={noop} />);
    const valueInput = screen.getByLabelText(/blood glucose/i);
    await userEvent.clear(valueInput);
    await userEvent.type(valueInput, '95');

    fireEvent.click(screen.getByRole('button', { name: /add reading/i }));

    expect(await screen.findByText(/already have a Morning \(fasting\)/i)).toBeInTheDocument();
  });

  it('renders "Update reading" button in edit mode', () => {
    const initial = {
      id: 5, date: '2026-10-01', slot: 'after_lunch', value: 140,
    };
    render(<ReadingForm initial={initial} onSaved={noop} onCancel={noop} />);
    expect(screen.getByRole('button', { name: /update reading/i })).toBeInTheDocument();
  });
});

