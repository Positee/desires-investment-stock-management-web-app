"use client";

import Form from "next/form";
import type { ComponentProps, FormEvent } from "react";

type AutoSubmitFormProps = Omit<ComponentProps<typeof Form>, "onChange">;

export function AutoSubmitForm(props: AutoSubmitFormProps) {
  function submitOnSelect(event: FormEvent<HTMLFormElement>) {
    if (event.target instanceof HTMLSelectElement) event.currentTarget.requestSubmit();
  }

  return <Form {...props} onChange={submitOnSelect} />;
}
