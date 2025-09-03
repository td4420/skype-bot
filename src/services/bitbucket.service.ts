import { ALL_BRANCHES_END_POINT, BIT_BUCKET_API_SERVER, MERGE_CONFLICT, PAGE_LENGTH } from '@/utils/const';
import { getApi, postApi } from '@/utils/fetchApi';
import { PrismaClient } from '@prisma/client';

class BitbucketService {
  public branch = new PrismaClient().branch;
  /**
   * Method to get all branches not updated for a certain period of time.
   *
   * @param {number} maxDay
   * @returns
   */
  public async getAllBranches(repoName: string, token: string, maxDay: number, isGetAll?: boolean): Promise<Array<any>> {
    const urlEndpoint = `${BIT_BUCKET_API_SERVER}${repoName}${ALL_BRANCHES_END_POINT}?pagelen=${PAGE_LENGTH}`;
    const { success, data } = await getApi(urlEndpoint, token);
    if (success) {
      const { values: branches, size } = data;
      const maxPage = parseInt((size / 10).toString()) + 1;

      //Convert day to milliseconds
      const maxTime = maxDay * 24 * 60 * 60 * 1000;

      let listBranchInvalid = branches.reduce((invalidBranches, branch) => {
        if (isGetAll || new Date(branch.target.date).getTime() + maxTime <= new Date().getTime()) {
          return [...invalidBranches, branch];
        }

        return [...invalidBranches];
      }, []);

      for (let i = 2; i <= maxPage; i++) {
        const { success, data } = await getApi(`${urlEndpoint}&page=${i}`, token);
        if (success && data) {
          const { values: pageBranches } = data;
          const invalidBranches = pageBranches.reduce((invalidBranches, branch) => {
            if (isGetAll || new Date(branch.target.date).getTime() + maxTime <= new Date().getTime()) {
              return [...invalidBranches, branch];
            }

            return [...invalidBranches];
          }, []);

          listBranchInvalid = [...listBranchInvalid, ...invalidBranches];
        }
      }

      return listBranchInvalid;
    } else {
      return null;
    }
  }

  /**
   * Method get branch not update since specific day
   *
   * @param {string} repoName
   * @param {string} maxDay
   * @returns
   */
  public async getAllBranchNotUpdate(repoName: string, maxDay: number) {
    try {
      const date = new Date();
      date.setDate(date.getDate() - maxDay);

      const branches = await this.branch.findMany({
        where: {
          repository: {
            fullName: repoName,
          },
          isUptoDate: false,
          updateAt: {
            lt: date,
          },
        },
      });

      return branches;
    } catch (error) {
      return null;
    }
  }

  /**
   * Method check branch is up to date with development branch
   *
   * @param {string} branchName
   * @param {string} developmentBranch
   * @returns boolean
   */
  public async isUptoDate(repoName: string, branchName: string, developmentBranch: string, token: string): Promise<boolean> {
    const params = `/commits/${branchName}?exclude=${developmentBranch}`;
    const { success, data } = await getApi(`${BIT_BUCKET_API_SERVER}${repoName}${params}`, token);
    if (success) {
      return data.values.length == 0;
    }

    return true;
  }

  /**
   * Method check branch is up to date with development branch
   *
   * @param {string} branchName
   * @param {string} developmentBranch
   * @returns array
   */
  public async getListNotUptoDate(repoName: string, branchName: string, developmentBranch: string, token: string): Promise<any[]> {
    const params = `/commits/${branchName}?exclude=${developmentBranch}`;
    const { success, data } = await getApi(`${BIT_BUCKET_API_SERVER}${repoName}${params}`, token);
    if (success) {
      return data.values;
    }

    return [];
  }

  /**
   * Method get branch link
   *
   * @param {string} repoName
   * @param {string} branchName
   * @returns
   */
  public getBranchLink(repoName: string, branchName: string) {
    return `https://bitbucket.org/${repoName}/branch/${branchName}`;
  }

  /**
   * Method get list branch invalid
   *
   * @param {number} maxDay
   * @returns
   */
  public async getAllBranchesInvalid(repoName: string, token: string, maxDay: number) {
    const { success, data } = await this.getBranchModels(repoName, token);
    if (success && data) {
      const destinationBranch = data.production?.name ?? 'production';
      const listBranchInvalid = await this.getAllBranchNotUpdate(repoName, maxDay);
      if (!listBranchInvalid) {
        return null;
      }

      const listInvalid = [];
      const listValid = [];
      for (let i = 0; i < listBranchInvalid.length; i++) {
        const isUptoDate = await this.isUptoDate(repoName, listBranchInvalid[i].name, destinationBranch, token);
        if (!isUptoDate) {
          listInvalid.push(listBranchInvalid[i]);
        } else {
          listValid.push(listBranchInvalid[i]);
        }
      }

      await this.branch.updateMany({
        where: {
          repository: {
            fullName: repoName,
          },
          name: {
            in: listValid.map(item => item.name),
          },
        },
        data: {
          isUptoDate: true,
        },
      });

      return listInvalid;
    } else {
      return null;
    }
  }

  /**
   * Method get branch model
   *
   * @param {string} repoName
   * @param {string} token
   * @returns
   */
  public async getBranchModels(repoName: string, token: string) {
    const getModelBranchEndPoint = `${BIT_BUCKET_API_SERVER}${repoName}/branching-model`;
    return await getApi(getModelBranchEndPoint, token);
  }

  /**
   * Method get list PR merge source branch into destination branch
   *
   * @param {string} repoName
   * @param {string} sourceBranch
   * @param {string} destinationBranch
   * @returns
   */
  public getListPR = async (repoName: string, sourceBranch: string, destinationBranch: string, token: string): Promise<string[]> => {
    const params = `/pullrequests?q=source.branch.name="${sourceBranch}"+AND+destination.branch.name="${destinationBranch}"`;
    const url = `${BIT_BUCKET_API_SERVER}${repoName}${params}`;
    const { success, data } = await getApi(url, token);
    if (success) {
      return data.values.map(item => item.links.html.href);
    }
    return [];
  };

  /**
   * Method create pull request
   *
   * @param repoName
   * @param sourceBranch
   * @param destinationBranch
   * @param token
   */
  public createPR = async (repoName: string, sourceBranch: string, destinationBranch: string, token: string) => {
    const params = `/pullrequests`;
    const url = `${BIT_BUCKET_API_SERVER}${repoName}${params}`;
    const bodyData = {
      title: 'My Title',
      source: {
        branch: {
          name: sourceBranch,
        },
      },
      destination: {
        branch: {
          name: destinationBranch,
        },
      },
    };
    return await postApi(url, bodyData, token);
  };

  /**
   * Method merge a pull request
   *
   * @param repoName
   * @param pullRequestId
   * @param token
   * @returns
   */
  public mergePR = async (repoName: string, pullRequestId: number, token: string) => {
    const params = `/pullrequests/${pullRequestId}/merge`;
    const url = `${BIT_BUCKET_API_SERVER}${repoName}${params}`;
    const bodyData = {
      type: '',
    };
    return await postApi(url, bodyData, token);
  };

  /**
   * Method check if 2 branch is conflict
   *
   * @param repoName
   * @param sourceBranch
   * @param destinationBranch
   * @param token
   * @returns
   */
  public checkConflict = async (repoName: string, sourceBranch: string, destinationBranch: string, token: string) => {
    const params = `/diffstat/${sourceBranch}..${destinationBranch}`;
    const url = `${BIT_BUCKET_API_SERVER}${repoName}${params}`;
    const {success, data} = await getApi(url, token);

    if (!success) {
      return {
        conflict: true,
        upToDate: false
      };
    }

    if (data.values.length === 0) {
      return {
        conflict: false,
        upToDate: true
      }
    }

    return {
      conflict: data.values[0].status === MERGE_CONFLICT,
      upToDate: false
    }
  }
}

export default BitbucketService;
