// PM2 process definition — rep.academyr.ir
module.exports = {
  apps: [
    {
      name: "gozareshyar",
      cwd: "/var/www/gozareshyar-app/web",
      script: "node_modules/next/dist/bin/next",
      args: "start -H 127.0.0.1 -p 3004",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "700M",
      env: { NODE_ENV: "production", PORT: "3004" },
      error_file: "/var/log/pm2/gozareshyar-error.log",
      out_file: "/var/log/pm2/gozareshyar-out.log",
      time: true
    }
  ]
};
