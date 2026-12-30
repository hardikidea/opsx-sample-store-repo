# opsx-sample-store-repo / infrastructure
# Terraform configuration for the execution plane.
#
# Commands:
#   terraform init
#   terraform fmt
#   terraform validate
#   terraform plan -var-file=terraform.tfvars
#   terraform apply -var-file=terraform.tfvars
#   terraform destroy -var-file=terraform.tfvars

locals {
  common_tags = {
    Environment = var.environment
    ManagedBy   = "terraform"
    App         = var.app_name
  }
}

resource "random_pet" "cluster_name" {
  prefix = var.app_name
  length = 2
}

locals {
  cluster_name = random_pet.cluster_name.id
}

output "cluster_name" {
  value       = random_pet.cluster_name.id
  description = "Generated cluster name"
}
