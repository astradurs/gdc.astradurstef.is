"use client";

import { Loader2Icon, Trash2Icon } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { useSyncedState } from "rwsdk/use-synced-state/hibernation/client";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { type Entry, getEntries, joinWaitlist, leaveWaitlist } from "./waitlist";

export function LiveWaitlist({ slug, initial }: { slug: string; initial: Entry[] }) {
  const [entries, setEntries] = useState(initial);
  const [version] = useSyncedState("", "waitlist-version", slug);
  const [pending, startTransition] = useTransition();
  const latest = useRef(0);

  useEffect(() => {
    if (!version) return;
    const request = ++latest.current;
    getEntries(slug).then((next) => {
      if (request === latest.current) setEntries(next);
    });
  }, [version, slug]);

  const run = (action: (slug: string) => Promise<unknown>) =>
    startTransition(async () => {
      await action(slug);
    });

  return (
    <div>
      <Button
        className="w-full"
        disabled={pending || entries.some((e) => e.isMe)}
        onClick={() => run(joinWaitlist)}
      >
        {pending ? <Loader2Icon className="animate-spin" /> : "Skrá mig"}
      </Button>
      <Table>
        <TableBody>
          {entries.map((entry, i) => (
            <TableRow key={i}>
              <TableCell>{i + 1}</TableCell>
              <TableCell>
                {entry.firstName} {entry.lastName}
              </TableCell>
              <TableCell>
                {entry.isMe ? (
                  <Button
                    variant="destructive"
                    size="icon"
                    aria-label="Afskrá mig"
                    disabled={pending}
                    onClick={() => run(leaveWaitlist)}
                  >
                    <Trash2Icon />
                  </Button>
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
