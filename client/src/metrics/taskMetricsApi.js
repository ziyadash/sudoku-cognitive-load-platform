export async function saveTaskMetrics(metrics) {
  const res = await fetch("http://localhost:3001/task-metrics", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(metrics),
  });

  if (!res.ok) {
    throw new Error("Failed to save task metrics");
  }

  return res.json();
}